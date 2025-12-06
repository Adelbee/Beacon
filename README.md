# Beacon - Full-Stack Platform Scaffold

A modern, scalable full-stack platform scaffold built with PNPM, Turborepo, Next.js 14, and Fastify.

## Project Structure

```
beacon/
├── apps/
│   ├── api/                 # Fastify API server
│   │   ├── src/
│   │   │   ├── index.ts     # Server entry point
│   │   │   ├── lib/         # Shared libraries
│   │   │   ├── middleware/  # Express/Fastify middleware
│   │   │   ├── routes/      # API routes
│   │   │   └── scripts/     # Database seeds, utilities
│   │   ├── prisma/          # Prisma schema and migrations
│   │   ├── Dockerfile
│   │   └── package.json
│   └── web/                 # Next.js 14 web app
│       ├── src/
│       │   ├── app/         # App directory (Next.js 14)
│       │   ├── components/  # React components
│       │   └── store/       # Zustand state management
│       ├── Dockerfile
│       └── package.json
├── packages/
│   ├── eslint-config/       # Shared ESLint configuration
│   ├── tsconfig/            # Shared TypeScript configurations
│   └── ui/                  # Shared UI components with shadcn/ui
├── docker-compose.yml       # Docker Compose for local development
├── turbo.json              # Turborepo configuration
├── pnpm-workspace.yaml     # PNPM workspace configuration
└── package.json            # Root package manifest

```

## Tech Stack

### Frontend (apps/web)
- **Framework**: Next.js 14+ with App Router
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Language**: TypeScript

### Backend (apps/api)
- **Framework**: Fastify with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis
- **Validation**: Zod
- **Logging**: Pino with pretty printer
- **Security**: Helmet for HTTP headers

### Shared Packages
- **eslint-config**: Centralized ESLint configuration
- **tsconfig**: TypeScript configurations for Node.js and Next.js
- **ui**: Shared UI components with Radix UI and CVA

## Prerequisites

- Node.js 20.x or higher
- pnpm 9.x (installed globally)
- Docker and Docker Compose (for containerized development)
- PostgreSQL 16 (or use Docker)
- Redis 7 (or use Docker)

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set up Environment Variables

Copy the example environment file and update with your values:

```bash
cp .env.example .env.local
```

### 3. Database Setup

#### Using Docker Compose (Recommended)

```bash
docker compose up -d
```

This will start:
- PostgreSQL database
- Redis cache
- Fastify API server
- Next.js web application

#### Manual Setup

```bash
# Run database migrations
cd apps/api
pnpm migrate

# Seed the database
pnpm seed
```

### 4. Development

#### Using Docker Compose

```bash
docker compose up -d
```

Access the applications:
- Web: http://localhost:3000
- API: http://localhost:3001

#### Local Development (without Docker)

Terminal 1 - Start the database:
```bash
docker compose up postgres redis
```

Terminal 2 - Run both apps with hot reload:
```bash
pnpm dev
```

This will start:
- Next.js dev server on http://localhost:3000
- Fastify dev server on http://localhost:3001

## Available Commands

### Root Commands (PNPM/Turbo)

```bash
# Start all apps in development mode
pnpm dev

# Build all apps and packages
pnpm build

# Run linting across all packages
pnpm lint

# Run type checking across all packages
pnpm type-check

# Run tests across all packages
pnpm test

# Clean all build artifacts and node_modules
pnpm clean

# Docker commands
pnpm docker:build    # Build Docker images
pnpm docker:up       # Start Docker containers
pnpm docker:down     # Stop Docker containers
```

### API (apps/api) Commands

```bash
cd apps/api

# Development with hot reload
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Linting
pnpm lint

# Type checking
pnpm type-check

# Database migrations
pnpm migrate              # Create and apply migrations
pnpm migrate:prod         # Apply migrations in production

# Database seeding
pnpm seed
```

### Web (apps/web) Commands

```bash
cd apps/web

# Development with hot reload
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Linting
pnpm lint

# Type checking
pnpm type-check

# Run tests
pnpm test
```

## Environment Variables

See `.env.example` for all available environment variables:

- **DATABASE_URL**: PostgreSQL connection string
- **REDIS_URL**: Redis connection string
- **CORS_ORIGIN**: Allowed CORS origins
- **NEXT_PUBLIC_API_URL**: Public API endpoint for the web app
- **NODE_ENV**: Environment (development, production)
- **LOG_LEVEL**: Logging level (info, debug, warn, error)

OAuth, email, and third-party API keys should also be configured in `.env.local`.

## API Structure

### Routes

- `GET /health` - Health check
- `GET /api/health` - API health check
- `GET /api/users` - List all users
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create new user

### Middleware

- **Helmet**: Secure HTTP headers
- **CORS**: Cross-Origin Resource Sharing
- **Request Logging**: Request/response logging with pino
- **Error Handling**: Global error handler with validation

## Database Migrations

### Creating a New Migration

```bash
cd apps/api
pnpm prisma migrate dev --name add_feature_name
```

### Reviewing the Schema

```bash
cd apps/api
pnpm prisma studio  # Opens Prisma Studio UI
```

## Docker Usage

### Build Images

```bash
pnpm docker:build
```

### Start Services

```bash
pnpm docker:up
```

### Stop Services

```bash
pnpm docker:down
```

### View Logs

```bash
docker compose logs -f [service-name]
```

Service names: `postgres`, `redis`, `api`, `web`, `seed`

## Testing

### Run All Tests

```bash
pnpm test
```

### Run Tests in Watch Mode

```bash
pnpm test -- --watch
```

### Run Tests with Coverage

```bash
pnpm test -- --coverage
```

## CI/CD Pipeline

The project includes a GitHub Actions workflow (`.github/workflows/ci.yml`) that runs:

1. **Linting**: ESLint checks across all packages
2. **Type Checking**: TypeScript compilation checks
3. **Testing**: Vitest test suite
4. **Docker Build**: Builds and caches Docker images

The workflow triggers on:
- Push to `main` and `develop` branches
- Pull requests to `main` and `develop` branches

## Code Quality

### Linting

```bash
pnpm lint
```

Uses ESLint with shared configuration for:
- TypeScript best practices
- React/Next.js conventions
- Prettier code formatting

### Type Checking

```bash
pnpm type-check
```

Runs TypeScript compiler in check mode across all packages.

### Formatting

```bash
# Check formatting (uses prettier from ESLint config)
pnpm lint

# Auto-format files
cd apps/web  # or apps/api
npx prettier --write "src/**/*.{ts,tsx,js,jsx}"
```

## Performance Optimization

### Build Optimization

- Turborepo caching for faster builds
- TypeScript incremental compilation
- Next.js SWC minification

### Runtime Optimization

- Redis caching layer
- Database connection pooling (Prisma)
- Efficient database queries with Prisma ORM

## Security Best Practices

- Helmet for secure HTTP headers
- CORS configuration
- Input validation with Zod
- Environment variable isolation
- Type-safe database queries with Prisma

## Troubleshooting

### Port Already in Use

If ports 3000, 3001, 5432, or 6379 are already in use:

```bash
# Kill the process using the port (macOS/Linux)
lsof -ti :3000 | xargs kill -9

# Or update docker-compose.yml to use different ports
```

### Database Connection Error

```bash
# Check if PostgreSQL is running
docker compose logs postgres

# Verify DATABASE_URL in .env.local
echo $DATABASE_URL

# Run migrations again
cd apps/api && pnpm prisma db push
```

### Build Failures

```bash
# Clean install all dependencies
pnpm clean
pnpm install

# Rebuild all packages
pnpm build
```

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes and ensure tests pass: `pnpm test`
3. Run linting and type-check: `pnpm lint && pnpm type-check`
4. Commit your changes: `git commit -am 'Add feature'`
5. Push to the branch: `git push origin feature/your-feature`
6. Open a Pull Request

## License

MIT

## Support

For issues and questions, please open an issue on the project repository.

## Deployment

### API Deployment

The API is containerized and ready for deployment to:
- Docker registry (Docker Hub, ECR, GCR)
- Kubernetes
- Cloud platforms (Heroku, Fly.io, Railway, etc.)

Build command:
```bash
docker build -f apps/api/Dockerfile -t beacon-api:latest .
```

### Web Deployment

The web app is built for Next.js 14 and ready for deployment to:
- Vercel (recommended)
- Netlify
- Docker containers
- Traditional Node.js hosting

Build command:
```bash
cd apps/web && pnpm build
```

## Roadmap

- [ ] Authentication (JWT, OAuth)
- [ ] WebSocket support for real-time features
- [ ] GraphQL API alternative
- [ ] Advanced caching strategies
- [ ] Monitoring and analytics
- [ ] Admin dashboard
- [ ] Email notifications
- [ ] Payment processing integration
