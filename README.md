# Connector Framework MVP

A modular data-ingestion framework supporting prioritized connectors for integrating multiple data sources (Stripe, Google Analytics, Salesforce, and custom REST APIs).

## Features

- **Unified Connector Interface**: Base connector class with standardized authentication, schema mapping, and error handling
- **Job Queue**: BullMQ-backed job queue (Redis) for prioritized and reliable sync processing
- **Multiple Connectors**: 
  - Stripe (payments KPIs: revenue, transactions, refunds)
  - Google Analytics (traffic KPIs: pageviews, sessions, conversions)
  - Salesforce (pipeline KPIs: deal values, stages)
  - Generic REST connector template for custom APIs
- **Metrics Storage**: PostgreSQL database for storing normalized metrics with audit trails
- **API**: RESTful API for managing data sources, triggering syncs, and querying metrics
- **Admin UI**: Web interface for connector management (to be implemented)
- **Monitoring**: Comprehensive logging and telemetry for sync operations
- **Error Handling & Retry Logic**: Exponential backoff with configurable retry attempts
- **Testing**: Full test coverage with mocked external APIs

## Architecture

### Project Structure

```
src/
├── connectors/
│   ├── base/
│   │   ├── connector.interface.ts    # Unified connector interface
│   │   └── base-connector.ts         # Base connector implementation
│   ├── stripe/
│   │   └── stripe.connector.ts
│   ├── google-analytics/
│   │   └── google-analytics.connector.ts
│   ├── salesforce/
│   │   └── salesforce.connector.ts
│   ├── rest/
│   │   └── rest.connector.ts
│   └── factory/
│       └── connector.factory.ts      # Connector factory pattern
├── entities/
│   ├── data-source.entity.ts         # Data source configuration
│   ├── sync-run.entity.ts            # Sync execution records
│   └── metric.entity.ts              # Normalized metrics
├── services/
│   ├── data-source.service.ts        # Data source management
│   └── sync.service.ts               # Sync orchestration
├── controllers/
│   ├── data-source.controller.ts     # Data source endpoints
│   ├── sync.controller.ts            # Sync endpoints
│   └── health.controller.ts          # Health check
├── jobs/
│   ├── sync.job.ts                   # Job definitions
│   └── sync.processor.ts             # Job processor
├── dto/
│   ├── create-data-source.dto.ts
│   ├── update-data-source.dto.ts
│   └── sync-request.dto.ts
├── app.module.ts                     # Main app module
└── main.ts                           # Application entry point
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 12+
- Redis 6+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd connector-framework
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=connector_framework

REDIS_HOST=localhost
REDIS_PORT=6379

STRIPE_API_KEY=sk_test_your_key
GA_CLIENT_ID=your-client-id
GA_CLIENT_SECRET=your-client-secret
```

4. Start the application:

**Development:**
```bash
npm run start:dev
```

**Production:**
```bash
npm run build
npm start
```

## API Documentation

API documentation is available at `http://localhost:3000/api/docs` (Swagger UI)

### Key Endpoints

#### Data Sources

- `POST /api/v1/data-sources` - Create a new data source
- `GET /api/v1/data-sources` - List all data sources
- `GET /api/v1/data-sources/:id` - Get data source details
- `PUT /api/v1/data-sources/:id` - Update data source
- `DELETE /api/v1/data-sources/:id` - Delete data source
- `POST /api/v1/data-sources/:id/test-connection` - Test connection
- `GET /api/v1/data-sources/supported-connectors` - List supported connectors

#### Sync Operations

- `POST /api/v1/sync/:dataSourceId/trigger` - Trigger manual sync
- `GET /api/v1/sync/:dataSourceId/runs` - Get sync history
- `GET /api/v1/sync/runs/:syncRunId` - Get sync run details
- `GET /api/v1/sync/:dataSourceId/metrics` - Query metrics

## Usage Examples

### 1. Create a Stripe Data Source

```bash
curl -X POST http://localhost:3000/api/v1/data-sources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Stripe Account",
    "type": "stripe",
    "userId": "user-123",
    "authConfig": {
      "apiKey": "sk_test_..."
    },
    "schemaMapping": {}
  }'
```

### 2. Test Connection

```bash
curl -X POST http://localhost:3000/api/v1/data-sources/{dataSourceId}/test-connection
```

### 3. Trigger a Sync

```bash
curl -X POST http://localhost:3000/api/v1/sync/{dataSourceId}/trigger \
  -H "Content-Type: application/json" \
  -d '{
    "startDate": "2024-01-01T00:00:00Z",
    "endDate": "2024-01-31T23:59:59Z",
    "priority": 5
  }'
```

### 4. Get Metrics

```bash
curl "http://localhost:3000/api/v1/sync/{dataSourceId}/metrics?metricType=revenue&startDate=2024-01-01&endDate=2024-01-31"
```

### 5. Add Google Analytics Data Source

```bash
curl -X POST http://localhost:3000/api/v1/data-sources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Google Analytics",
    "type": "google_analytics",
    "userId": "user-123",
    "authConfig": {
      "clientId": "your-client-id",
      "clientSecret": "your-client-secret",
      "refreshToken": "your-refresh-token"
    },
    "schemaMapping": {
      "propertyId": "GA_PROPERTY_ID"
    }
  }'
```

### 6. Add Salesforce Data Source

```bash
curl -X POST http://localhost:3000/api/v1/data-sources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Salesforce",
    "type": "salesforce",
    "userId": "user-123",
    "authConfig": {
      "clientId": "your-client-id",
      "clientSecret": "your-client-secret",
      "refreshToken": "your-refresh-token",
      "instanceUrl": "https://your-instance.salesforce.com"
    }
  }'
```

### 7. Add Custom REST API Data Source

```bash
curl -X POST http://localhost:3000/api/v1/data-sources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Custom API",
    "type": "rest",
    "userId": "user-123",
    "authConfig": {
      "type": "bearer_token",
      "token": "your-token"
    },
    "schemaMapping": {
      "endpoint": "https://api.example.com/metrics",
      "fieldMappings": {
        "metricType": "type",
        "value": "amount",
        "timestamp": "date",
        "dimensions": {
          "region": "location"
        }
      }
    },
    "syncConfig": {
      "pageSize": 100
    }
  }'
```

## Connector Types

### Stripe
- **Metrics**: revenue, transactions, failed_transactions, refunds, MRR, ARR
- **Auth**: API Key
- **Features**: Full transaction history, automatic pagination

### Google Analytics
- **Metrics**: pageviews, sessions, bounce_rate, avg_session_duration, conversions, revenue
- **Auth**: OAuth 2.0 (refresh token)
- **Features**: Property-based reporting, date range filtering

### Salesforce
- **Metrics**: pipeline_value, deals_won, deals_lost, conversion_rate
- **Auth**: OAuth 2.0 (refresh token)
- **Features**: SOQL query execution, stage-based filtering

### REST (Generic Template)
- **Metrics**: Custom metrics based on API response
- **Auth**: Bearer token, API Key, or Basic auth
- **Features**: Configurable field mapping, automatic pagination

## Unified Connector Interface

All connectors implement the `IConnector` interface:

```typescript
interface IConnector {
  // Configuration
  init(config: ConnectorConfig): Promise<void>;
  
  // Authentication
  authenticate(): Promise<void>;
  
  // Data fetching
  fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]>;
  
  // Health check
  healthCheck(): Promise<boolean>;
  
  // Get supported metrics
  getSupportedMetrics(): string[];
  
  // Validate configuration
  validateConfig(config: ConnectorConfig): Promise<{ valid: boolean; errors?: string[] }>;
}
```

## Error Handling & Retry Logic

- **Exponential Backoff**: Failed requests retry with exponential backoff (2^attempt * delay)
- **Configurable Retries**: Up to 3 attempts per sync (configurable via `syncConfig.maxRetries`)
- **Timeout Handling**: 30-second default timeout per request (configurable)
- **Audit Logging**: All errors logged in sync run records with timestamps

## Database Schema

### data_sources
- `id` (UUID, PK)
- `name` (String)
- `type` (String)
- `status` (String: active, inactive, error)
- `authConfig` (JSONB) - Auth credentials
- `schemaMapping` (JSONB) - Field mappings
- `syncConfig` (JSONB) - Sync settings
- `metadata` (JSONB) - Custom metadata
- `createdAt` (Timestamp)
- `updatedAt` (Timestamp)

### sync_runs
- `id` (UUID, PK)
- `dataSourceId` (UUID, FK)
- `status` (String: pending, running, success, error)
- `recordsIngested` (Integer)
- `startedAt` (Timestamp)
- `completedAt` (Timestamp)
- `durationMs` (Integer)
- `error` (String)
- `retryCount` (Integer)
- `logs` (JSONB) - Log entries with timestamps
- `metadata` (JSONB)

### metrics
- `id` (UUID, PK)
- `dataSourceId` (UUID, FK)
- `metricType` (String)
- `timestamp` (Timestamp, indexed)
- `value` (Numeric)
- `dimensions` (JSONB) - Additional dimensions
- `sourceId` (String) - Original ID from source
- `metadata` (JSONB) - Raw data
- `createdAt` (Timestamp)
- `updatedAt` (Timestamp)

## Testing

Run tests:
```bash
npm test
```

Run tests with coverage:
```bash
npm run test:cov
```

Tests include:
- Connector configuration validation
- API endpoint functionality
- Metric normalization
- Pagination handling
- Error handling and retry logic
- Auth header generation

## Job Queue Configuration

The system uses BullMQ for job queue management:

- **Queue**: `connector-sync`
- **Concurrency**: 5 jobs processed simultaneously
- **Priority**: Jobs prioritized by numeric priority (1-10, higher = earlier execution)
- **Retries**: 3 automatic retries with exponential backoff
- **Auto-cleanup**: Completed jobs automatically removed

## Logging & Telemetry

- **Logger**: Winston
- **Log Levels**: info, warn, error, debug
- **Sync Metrics**: Duration, records ingested, error count
- **Audit Trail**: All sync operations logged with full context

## Performance Considerations

- **Pagination**: Automatic handling with configurable page sizes
- **Database Indices**: Metrics indexed by dataSourceId and timestamp
- **Connection Pooling**: PostgreSQL connection pooling for efficiency
- **Redis Caching**: Can be extended for caching API responses

## Future Enhancements

- Admin UI dashboard
- Real-time sync status updates via WebSockets
- Metric visualization and dashboards
- Advanced scheduling (cron-based)
- Data transformation pipelines
- Webhook support for external triggers
- OAuth provider integration (avoid storing secrets)
- Multi-tenancy support

## License

MIT
