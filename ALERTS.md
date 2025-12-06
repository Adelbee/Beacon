# Alert System Documentation

## Overview

The alert system is designed to monitor KPI metrics and trigger notifications when specific conditions are met. It supports multiple notification channels (Email, Slack, Webhooks) with retry logic and persistence via Redis queue.

## Architecture

### Components

1. **Alert Rules** - User-defined rules specifying:
   - Metric target to monitor
   - Evaluation condition (ABOVE, BELOW, PERCENT_CHANGE)
   - Threshold value
   - Time window for evaluation
   - Notification channels

2. **Alert Evaluator Service** - Background service that:
   - Runs on a configurable schedule (default: 60 seconds)
   - Evaluates all enabled alert rules
   - Compares latest metrics against thresholds
   - Triggers alerts when conditions are met
   - Queues notifications for delivery

3. **Notification Handlers** - Send alerts via:
   - Email (Resend/SES - placeholder for integration)
   - Slack Webhooks
   - Generic Webhooks with retry logic

4. **Alert Events** - Audit log tracking:
   - When alerts were triggered
   - Notification delivery status
   - Error details and retry attempts

## Database Schema

### Models

#### AlertRule
- Core alert configuration
- Links to user and multiple notification channels
- Stores metric target, thresholds, evaluation window
- Supports anomaly detection flag

#### AlertChannel
- Notification destination configuration
- Stores channel type and provider-specific config (JSON)
- Multiple channels per alert for redundancy

#### AlertEvent
- Audit trail of all alert triggers
- Tracks delivery status (TRIGGERED, SENT, FAILED, ACKNOWLEDGED)
- Records metric value and threshold for reference

#### KPI & Metric
- KPI definitions and metric data points
- Metrics timestamped for historical analysis
- Used as data source for alert evaluation

## API Endpoints

### Alert Rules

```
POST   /api/alerts              # Create alert
GET    /api/alerts              # List alerts (filterable by userId, enabled)
GET    /api/alerts/:id          # Get alert details
PUT    /api/alerts/:id          # Update alert
DELETE /api/alerts/:id          # Delete alert
```

### Metrics

```
POST   /api/kpis/:id/metrics    # Add metric data
GET    /api/kpis/:id/metrics    # Get recent metrics
```

### Events (Audit Log)

```
GET    /api/alerts/events                     # List all events
GET    /api/alerts/:id/events                 # List events for specific alert
PATCH  /api/alerts/events/:id/acknowledge     # Mark event as acknowledged
```

## Usage

### Creating an Alert

```bash
curl -X POST http://localhost:3001/api/alerts \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-123",
    "name": "High CPU Usage",
    "description": "Alert when CPU exceeds 80%",
    "metricTarget": "cpu-usage",
    "condition": "ABOVE",
    "threshold": 80,
    "window": 300,
    "channels": [
      {
        "type": "EMAIL",
        "config": { "recipient": "ops@company.com" }
      },
      {
        "type": "SLACK",
        "config": { "webhookUrl": "https://hooks.slack.com/..." }
      }
    ]
  }'
```

### Adding Metrics

```bash
curl -X POST http://localhost:3001/api/kpis/kpi-123/metrics \
  -H "Content-Type: application/json" \
  -d '{
    "value": 75.5,
    "timestamp": "2024-01-15T10:30:00Z"
  }'
```

### Alert Conditions

#### ABOVE
Triggers when metric value exceeds the threshold
```
threshold: 80
value: 85 → TRIGGER
value: 75 → no trigger
```

#### BELOW
Triggers when metric value falls below the threshold
```
threshold: 99
value: 98 → TRIGGER
value: 100 → no trigger
```

#### PERCENT_CHANGE
Triggers when metric changes by specified percentage
```
threshold: 80 (ignored)
percentage: 25
oldValue: 100, newValue: 125 → +25% → TRIGGER
oldValue: 100, newValue: 120 → +20% → no trigger
```

## Running the Evaluator

```bash
# Development
npm run alert-evaluator

# In docker-compose (add to services)
services:
  alert-evaluator:
    build:
      context: .
      dockerfile: Dockerfile
    command: npm run alert-evaluator
    environment:
      - DATABASE_URL=postgresql://...
      - REDIS_URL=redis://redis:6379
      - ALERT_EVALUATION_INTERVAL=60
```

## Environment Variables

```env
DATABASE_URL=postgresql://user:password@localhost:5432/alerts
REDIS_URL=redis://localhost:6379
ALERT_EVALUATION_INTERVAL=60              # Seconds between evaluations
LOG_LEVEL=info
RESEND_API_KEY=your_resend_key           # For email notifications
APP_URL=http://localhost:3000             # For alert links in Slack
```

## Notification Channels

### Email

Configure via UI or API:
```json
{
  "type": "EMAIL",
  "config": { "recipient": "user@example.com" }
}
```

Integration placeholder in `/apps/api/src/lib/notifications.ts`. Implement with:
- Resend (recommended)
- AWS SES
- SendGrid

### Slack

1. Create Slack App at https://api.slack.com/apps
2. Enable Incoming Webhooks
3. Create webhook URL
4. Add to alert:
```json
{
  "type": "SLACK",
  "config": { "webhookUrl": "https://hooks.slack.com/services/..." }
}
```

### Webhook

Generic webhook for custom integrations:
```json
{
  "type": "WEBHOOK",
  "config": {
    "url": "https://your-service.com/alerts",
    "headers": { "Authorization": "Bearer token123" }
  }
}
```

Receives payload:
```json
{
  "alert": {
    "id": "alert-123",
    "name": "Alert Name",
    "metricValue": 85,
    "threshold": 80,
    "timestamp": "2024-01-15T10:30:00Z"
  },
  "event": {
    "id": "event-456"
  }
}
```

## Retry Logic

Failed notifications are automatically retried:
- Max retries: 3
- Retry delay: Exponential backoff (5s, 10s, 20s)
- Stored in Redis queue with TTL of 24 hours
- Marked as FAILED after max retries exceeded

## Frontend Components

### AlertManagement
- List all alerts
- Create/edit alerts
- Delete alerts with confirmation

### AlertForm
- Form builder with validation
- Channel configuration UI
- Metric target and condition selection
- Real-time preview of metric values

### AlertAuditLog
- Timeline view of alert events
- Filter by status (TRIGGERED, SENT, FAILED, ACKNOWLEDGED)
- Acknowledge events
- Load more pagination

## Testing

### Unit Tests
```bash
npm test -- alertEvaluator.test.ts
npm test -- notifications.test.ts
```

### API Tests
```bash
npm test -- alerts.api.test.ts
```

### Manual Testing

1. Create KPI and add metrics
2. Create alert rule pointing to KPI
3. Add metrics that trigger condition
4. Monitor Redis queue and alert events
5. Verify notification delivery

## Anomaly Detection (Placeholder)

The system includes an `anomalyDetection` flag for future integration with forecasting services:

```json
{
  "anomalyDetection": true
  // Could call ML endpoint to establish baseline
  // Compare current metric against baseline
  // Trigger on anomalies vs threshold
}
```

## Performance Considerations

- Metrics indexed by KPI and timestamp for fast queries
- Alert rules indexed by userId for efficient list queries
- Evaluation window prevents redundant calculations
- Redis queue prevents blocking notification sends
- Batch evaluation of all alerts in single pass

## Future Enhancements

- [ ] Aggregate conditions (AND/OR multiple metrics)
- [ ] Custom evaluation logic via expressions
- [ ] Alert templates and duplications
- [ ] Notification groups/recipients
- [ ] WebSocket-based real-time notifications
- [ ] Email template customization
- [ ] Slack thread management
- [ ] Escalation policies
- [ ] Integration with PagerDuty/OpsGenie
