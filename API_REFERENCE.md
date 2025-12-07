# API Reference

## Overview

The Connector Framework API provides RESTful endpoints for managing data sources, triggering syncs, and querying metrics.

**Base URL**: `http://localhost:3000/api/v1`

**Authentication**: Bearer token (JWT) - to be implemented

## Data Sources

### Create Data Source

Create a new data source configuration.

```http
POST /data-sources
Content-Type: application/json

{
  "name": "My Stripe Account",
  "type": "stripe",
  "userId": "user-123",
  "authConfig": {
    "apiKey": "sk_test_..."
  },
  "schemaMapping": {},
  "syncConfig": {
    "priority": 5,
    "maxRetries": 3,
    "pageSize": 100
  }
}
```

**Response** (201):
```json
{
  "id": "uuid",
  "name": "My Stripe Account",
  "type": "stripe",
  "status": "active",
  "authConfig": {...},
  "schemaMapping": {...},
  "syncConfig": {...},
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Errors**:
- `400 Bad Request`: Invalid configuration
- `422 Unprocessable Entity`: Validation failed

---

### List Data Sources

Get all data sources.

```http
GET /data-sources
```

**Response** (200):
```json
[
  {
    "id": "uuid",
    "name": "My Stripe Account",
    "type": "stripe",
    "status": "active",
    "createdAt": "2024-01-01T00:00:00Z"
  }
]
```

---

### Get Data Source

Get a specific data source.

```http
GET /data-sources/{dataSourceId}
```

**Response** (200):
```json
{
  "id": "uuid",
  "name": "My Stripe Account",
  "type": "stripe",
  "status": "active",
  "authConfig": {...},
  "schemaMapping": {...},
  "syncConfig": {...},
  "metadata": {...},
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Errors**:
- `404 Not Found`: Data source not found

---

### Update Data Source

Update a data source configuration.

```http
PUT /data-sources/{dataSourceId}
Content-Type: application/json

{
  "name": "Updated Name",
  "authConfig": {...},
  "schemaMapping": {...},
  "syncConfig": {...}
}
```

**Response** (200):
```json
{
  "id": "uuid",
  "name": "Updated Name",
  "status": "active",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

**Errors**:
- `404 Not Found`: Data source not found
- `400 Bad Request`: Invalid configuration

---

### Delete Data Source

Delete a data source.

```http
DELETE /data-sources/{dataSourceId}
```

**Response** (200):
```json
{
  "success": true
}
```

**Errors**:
- `404 Not Found`: Data source not found

---

### Test Connection

Test if the data source can connect successfully.

```http
POST /data-sources/{dataSourceId}/test-connection
```

**Response** (200):
```json
{
  "healthy": true
}
```

**Response** (200):
```json
{
  "healthy": false,
  "error": "Authentication failed"
}
```

---

### Get Supported Connectors

Get a list of supported connector types with their supported metrics.

```http
GET /data-sources/supported-connectors
```

**Response** (200):
```json
[
  {
    "type": "stripe",
    "metrics": ["revenue", "transactions", "failed_transactions", "refunds"]
  },
  {
    "type": "google_analytics",
    "metrics": ["pageviews", "sessions", "bounce_rate", "conversions"]
  },
  {
    "type": "salesforce",
    "metrics": ["pipeline_value", "deals_won", "deals_lost"]
  },
  {
    "type": "rest",
    "metrics": ["custom_metric"]
  }
]
```

---

## Sync Operations

### Trigger Manual Sync

Queue a manual sync for a data source.

```http
POST /sync/{dataSourceId}/trigger
Content-Type: application/json

{
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-01-31T23:59:59Z",
  "priority": 5
}
```

**Response** (202):
```json
{
  "jobId": "job-uuid",
  "status": "queued"
}
```

**Errors**:
- `400 Bad Request`: Invalid date range
- `404 Not Found`: Data source not found

---

### Get Sync History

Get sync run history for a data source.

```http
GET /sync/{dataSourceId}/runs?limit=50
```

**Query Parameters**:
- `limit` (optional): Number of results (default: 50, max: 1000)

**Response** (200):
```json
[
  {
    "id": "sync-run-uuid",
    "dataSourceId": "data-source-uuid",
    "status": "success",
    "recordsIngested": 1500,
    "durationMs": 5000,
    "error": null,
    "retryCount": 0,
    "startedAt": "2024-01-01T00:00:00Z",
    "completedAt": "2024-01-01T00:05:00Z",
    "logs": [
      {
        "timestamp": "2024-01-01T00:00:00Z",
        "level": "info",
        "message": "Sync started"
      }
    ]
  }
]
```

---

### Get Sync Run Details

Get detailed information about a specific sync run.

```http
GET /sync/runs/{syncRunId}
```

**Response** (200):
```json
{
  "id": "sync-run-uuid",
  "dataSourceId": "data-source-uuid",
  "status": "success",
  "recordsIngested": 1500,
  "durationMs": 5000,
  "error": null,
  "retryCount": 0,
  "startedAt": "2024-01-01T00:00:00Z",
  "completedAt": "2024-01-01T00:05:00Z",
  "metadata": {...},
  "logs": [...]
}
```

**Errors**:
- `404 Not Found`: Sync run not found

---

### Get Metrics

Query metrics for a data source.

```http
GET /sync/{dataSourceId}/metrics?metricType=revenue&startDate=2024-01-01&endDate=2024-01-31&limit=1000
```

**Query Parameters**:
- `metricType` (optional): Filter by metric type
- `startDate` (optional): Filter by start date (ISO 8601)
- `endDate` (optional): Filter by end date (ISO 8601)
- `limit` (optional): Number of results (default: 1000)

**Response** (200):
```json
[
  {
    "id": "metric-uuid",
    "dataSourceId": "data-source-uuid",
    "metricType": "revenue",
    "timestamp": "2024-01-01T00:00:00Z",
    "value": 1500.50,
    "dimensions": {
      "currency": "USD",
      "status": "completed"
    },
    "sourceId": "charge_xxx",
    "metadata": {...}
  }
]
```

---

## Telemetry

### Get Sync Metrics

Get aggregated metrics for sync operations.

```http
GET /telemetry/metrics?dataSourceId=data-source-uuid
```

**Query Parameters**:
- `dataSourceId` (optional): Filter by data source (returns global metrics if omitted)

**Response** (200):
```json
{
  "totalSyncs": 150,
  "successfulSyncs": 148,
  "failedSyncs": 2,
  "averageDurationMs": 5200,
  "averageRecordsIngested": 1250,
  "totalRecordsIngested": 187500,
  "errorRate": 1.33,
  "lastSyncTime": "2024-01-15T10:30:00Z"
}
```

---

## Health Check

### Health Status

Check API health and readiness.

```http
GET /health
```

**Response** (200):
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

---

## Data Models

### DataSource

```json
{
  "id": "uuid",
  "name": "string",
  "type": "stripe | google_analytics | salesforce | rest",
  "status": "active | inactive | error",
  "authConfig": {
    "type": "oauth | api_key | bearer_token | basic",
    "...": "..."
  },
  "schemaMapping": {
    "...": "..."
  },
  "syncConfig": {
    "priority": "1-10",
    "maxRetries": "number",
    "retryDelayMs": "number",
    "timeoutMs": "number",
    "pageSize": "number"
  },
  "metadata": {},
  "createdAt": "ISO 8601 timestamp",
  "updatedAt": "ISO 8601 timestamp"
}
```

### SyncRun

```json
{
  "id": "uuid",
  "dataSourceId": "uuid",
  "status": "pending | running | success | error",
  "recordsIngested": "number",
  "durationMs": "number",
  "error": "string or null",
  "retryCount": "number",
  "startedAt": "ISO 8601 timestamp",
  "completedAt": "ISO 8601 timestamp",
  "logs": [
    {
      "timestamp": "ISO 8601 timestamp",
      "level": "info | warn | error",
      "message": "string"
    }
  ],
  "metadata": {}
}
```

### Metric

```json
{
  "id": "uuid",
  "dataSourceId": "uuid",
  "metricType": "string",
  "timestamp": "ISO 8601 timestamp",
  "value": "number",
  "dimensions": {},
  "sourceId": "string",
  "metadata": {}
}
```

---

## Connector-Specific Examples

### Stripe

**Create**:
```json
{
  "name": "Stripe Account",
  "type": "stripe",
  "userId": "user-123",
  "authConfig": {
    "apiKey": "sk_test_your_key"
  },
  "schemaMapping": {},
  "syncConfig": {
    "priority": 7
  }
}
```

**Supported Metrics**: `revenue`, `transactions`, `failed_transactions`, `refunds`, `mrr`, `arr`

---

### Google Analytics

**Create**:
```json
{
  "name": "Google Analytics",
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
}
```

**Supported Metrics**: `pageviews`, `sessions`, `bounce_rate`, `avg_session_duration`, `conversions`, `revenue`

---

### Salesforce

**Create**:
```json
{
  "name": "Salesforce",
  "type": "salesforce",
  "userId": "user-123",
  "authConfig": {
    "clientId": "your-client-id",
    "clientSecret": "your-client-secret",
    "refreshToken": "your-refresh-token",
    "instanceUrl": "https://your-instance.salesforce.com"
  }
}
```

**Supported Metrics**: `pipeline_value`, `deals_won`, `deals_lost`, `conversion_rate`

---

### REST (Generic)

**Create**:
```json
{
  "name": "Custom API",
  "type": "rest",
  "userId": "user-123",
  "authConfig": {
    "type": "bearer_token",
    "token": "your-token"
  },
  "schemaMapping": {
    "endpoint": "https://api.example.com/metrics",
    "method": "GET",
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
}
```

**Supported Metrics**: Any custom metrics defined by the API

---

## Error Responses

All error responses follow this format:

```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
```

### Common Status Codes

- `200 OK`: Successful GET/PUT/DELETE
- `201 Created`: Successful POST
- `202 Accepted`: Request queued (async operations)
- `400 Bad Request`: Invalid input
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `422 Unprocessable Entity`: Validation failed
- `500 Internal Server Error`: Server error
- `503 Service Unavailable`: Service temporarily unavailable

---

## Rate Limiting

Rate limiting is applied per endpoint:

- Global: 1000 requests/hour
- Sync trigger: 100 requests/hour per data source
- Data source creation: 50 requests/hour

Response headers include:
- `X-RateLimit-Limit`: Request limit
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Timestamp when limit resets

---

## Pagination

List endpoints support pagination with:
- `limit`: Number of results (1-1000, default: 50)
- `offset`: Number of items to skip (default: 0)

Example:
```http
GET /data-sources?limit=20&offset=40
```

---

## Sorting

List endpoints support sorting with:
- `sortBy`: Field to sort by
- `sortOrder`: `asc` or `desc` (default: `desc`)

Example:
```http
GET /sync/runs?sortBy=createdAt&sortOrder=desc
```

---

## Filtering

Metrics endpoint supports filtering:

```http
GET /sync/{dataSourceId}/metrics?metricType=revenue&startDate=2024-01-01&endDate=2024-01-31
```

---

## WebSocket Events (Future)

Real-time sync status updates (to be implemented):

```
ws://localhost:3000/ws/sync/{dataSourceId}
```

Events:
- `sync:started`
- `sync:progress`
- `sync:completed`
- `sync:failed`
