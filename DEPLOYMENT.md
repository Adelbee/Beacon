# Deployment Guide

## Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL 12+
- Redis 6+
- Docker & Docker Compose (optional)

### Quick Start with Docker Compose

1. Start the database and Redis:
```bash
docker-compose up -d
```

2. Create .env file:
```bash
cp .env.example .env
```

3. Install dependencies and run migrations:
```bash
npm install
npm run build
```

4. Start the application:
```bash
npm run start:dev
```

The API will be available at `http://localhost:3000` and Swagger docs at `http://localhost:3000/api/docs`.

## Docker Deployment

### Build Docker Image

Create a `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist

EXPOSE 3000

CMD ["node", "dist/main.js"]
```

Build the image:
```bash
npm run build
docker build -t connector-framework:latest .
```

### Docker Compose for Production

Create a `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  app:
    image: connector-framework:latest
    container_name: connector-framework-app
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      DB_PORT: 5432
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      DB_NAME: ${DB_NAME}
      REDIS_HOST: redis
      REDIS_PORT: 6379
      REDIS_PASSWORD: ${REDIS_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
    ports:
      - '3000:3000'
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped

  postgres:
    image: postgres:15-alpine
    container_name: connector-framework-postgres
    environment:
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U ${DB_USER}']
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    container_name: connector-framework-redis
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', 'ping']
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

Deploy with:
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## Kubernetes Deployment

### Create Kubernetes Manifests

1. **ConfigMap** for environment variables:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: connector-framework-config
data:
  NODE_ENV: "production"
  DB_HOST: "postgres"
  DB_PORT: "5432"
  REDIS_HOST: "redis"
  REDIS_PORT: "6379"
```

2. **Secrets** for sensitive data:

```bash
kubectl create secret generic connector-framework-secrets \
  --from-literal=DB_USER=postgres \
  --from-literal=DB_PASSWORD=your-password \
  --from-literal=REDIS_PASSWORD=your-password \
  --from-literal=JWT_SECRET=your-secret
```

3. **Deployment**:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: connector-framework
spec:
  replicas: 3
  selector:
    matchLabels:
      app: connector-framework
  template:
    metadata:
      labels:
        app: connector-framework
    spec:
      containers:
      - name: app
        image: connector-framework:latest
        imagePullPolicy: Always
        ports:
        - containerPort: 3000
        envFrom:
        - configMapRef:
            name: connector-framework-config
        - secretRef:
            name: connector-framework-secrets
        livenessProbe:
          httpGet:
            path: /api/v1/health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/v1/health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
```

4. **Service**:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: connector-framework
spec:
  selector:
    app: connector-framework
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: LoadBalancer
```

Apply manifests:
```bash
kubectl apply -f configmap.yaml
kubectl apply -f secrets.yaml
kubectl apply -f deployment.yaml
kubectl apply -f service.yaml
```

## AWS Deployment (ECS)

### 1. Create ECR Repository

```bash
aws ecr create-repository --repository-name connector-framework
```

### 2. Push Docker Image

```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

docker build -t connector-framework:latest .

docker tag connector-framework:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/connector-framework:latest

docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/connector-framework:latest
```

### 3. Create ECS Task Definition

```json
{
  "family": "connector-framework",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "connector-framework",
      "image": "<account-id>.dkr.ecr.us-east-1.amazonaws.com/connector-framework:latest",
      "portMappings": [
        {
          "containerPort": 3000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "NODE_ENV",
          "value": "production"
        },
        {
          "name": "DB_HOST",
          "value": "your-rds-endpoint"
        }
      ],
      "secrets": [
        {
          "name": "DB_PASSWORD",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:db-password"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/connector-framework",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

### 4. Create ECS Service

```bash
aws ecs create-service \
  --cluster default \
  --service-name connector-framework \
  --task-definition connector-framework:1 \
  --desired-count 3 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx,subnet-yyy],securityGroups=[sg-xxx],assignPublicIp=ENABLED}" \
  --load-balancers targetGroupArn=arn:aws:elasticloadbalancing:...,containerName=connector-framework,containerPort=3000
```

## Heroku Deployment

### 1. Create Heroku App

```bash
heroku create connector-framework
```

### 2. Add PostgreSQL Add-on

```bash
heroku addons:create heroku-postgresql:standard-0
```

### 3. Add Redis Add-on

```bash
heroku addons:create heroku-redis:premium-0
```

### 4. Set Environment Variables

```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret
```

### 5. Deploy

```bash
git push heroku main
```

## Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Environment | `production` |
| `PORT` | Server port | `3000` |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | `secure-password` |
| `DB_NAME` | Database name | `connector_framework` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `REDIS_PASSWORD` | Redis password | `redis-password` |
| `JWT_SECRET` | JWT signing secret | `your-secret-key` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `LOG_LEVEL` | Logging level | `info` |
| `STRIPE_API_KEY` | Stripe API key | - |
| `GA_CLIENT_ID` | Google Analytics client ID | - |
| `GA_CLIENT_SECRET` | Google Analytics client secret | - |
| `SF_CLIENT_ID` | Salesforce client ID | - |

## Monitoring & Logging

### CloudWatch (AWS)

```bash
aws logs create-log-group --log-group-name /ecs/connector-framework
aws logs create-log-stream --log-group-name /ecs/connector-framework --log-stream-name ecs-stream
```

### ELK Stack

Use Winston logger integration with Elasticsearch for centralized logging.

## Backup & Restore

### PostgreSQL Backup

```bash
pg_dump -U postgres connector_framework > backup.sql
```

### PostgreSQL Restore

```bash
psql -U postgres connector_framework < backup.sql
```

### Redis Backup

```bash
redis-cli --rdb /path/to/dump.rdb
```

## Health Checks

API health endpoint:
```bash
curl http://localhost:3000/api/v1/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## Scaling

### Horizontal Scaling

For multiple instances:
- Use load balancer (AWS ALB, Nginx, etc.)
- Share PostgreSQL database
- Share Redis instance
- Configure job queue with distributed workers

### Vertical Scaling

Increase resources:
- CPU and memory allocation
- Database instance size
- Redis memory

## Troubleshooting

### Database Connection Issues

```bash
# Test connection
psql -h localhost -U postgres -d connector_framework

# Check credentials in .env
cat .env | grep DB_
```

### Redis Connection Issues

```bash
# Test connection
redis-cli ping

# Check configuration
redis-cli CONFIG GET "*"
```

### Job Queue Issues

```bash
# Monitor queue in development
npm run start:dev

# Check queue size
redis-cli LLEN bull:connector-sync:
```

## Performance Optimization

1. **Database Query Optimization**
   - Add indices on frequently queried columns
   - Use query pagination

2. **Caching**
   - Cache connector configurations
   - Cache metric queries with TTL

3. **Connection Pooling**
   - Configure max connections in PostgreSQL
   - Use connection pool for Redis

4. **Compression**
   - Enable gzip compression in API responses

5. **Rate Limiting**
   - Implement rate limiting on API endpoints
   - Throttle external API calls
