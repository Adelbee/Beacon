# Auth Workspace Core with KPI Dashboard

A comprehensive authentication, collaboration, and KPI dashboard system built with Next.js, Fastify, Prisma, PostgreSQL, and Recharts.

## Features

- **Authentication**: Email/password authentication with JWT sessions
- **Workspace Management**: Create and manage workspaces with role-based access control
- **Team Collaboration**: Invite team members via email links/tokens
- **API Tokens**: Generate and manage API tokens for programmatic access
- **Role-Based Permissions**: Owner, Admin, and Member roles with hierarchical permissions
- **Session Management**: Redis-based session caching for improved performance
- **Modern UI**: Built with shadcn/ui components and Tailwind CSS
- **KPI Dashboard**: Interactive dashboard with customizable widgets and real-time metrics
  - Drag-and-drop widget layout management
  - Multiple widget types: KPI cards, line charts, bar charts, data tables
  - Real-time metric data with Redis caching
  - Light/dark theme support
  - Drill-down interactions for detailed data exploration
  - Metric filtering and time range selection

## Architecture

### Backend (Fastify)
- **Framework**: Fastify with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis for session management
- **Authentication**: JWT-based with middleware protection
- **Validation**: Zod schemas for request/response validation

### Frontend (Next.js)
- **Framework**: Next.js 14 with App Router
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS
- **State Management**: TanStack Query for server state
- **Forms**: React Hook Form with Zod validation

## Dashboard System

### Widget Types

1. **KPI Card**: Displays a single metric value with optional trend
   - Configuration: title, description, metric selection
   - Display: Large number with optional comparison data

2. **Line Chart**: Time-series visualization for trend analysis
   - Configuration: title, metric, time range, aggregation
   - Features: Click data points for drill-down, hover tooltips

3. **Bar Chart**: Categorical or time-based comparison
   - Configuration: title, metric, dimensions, color scheme
   - Features: Hover details, comparison highlighting

4. **Data Table**: Structured data display with pagination
   - Configuration: title, metric, columns, sort options
   - Features: Searchable, paginated, sortable columns

### Dashboard Features

- **Drag-and-drop Layout**: Reorder widgets in edit mode using @dnd-kit
- **Real-time Updates**: Automatic refresh of metric data (30-second intervals)
- **Caching Strategy**: Redis-backed caching (5-minute TTL for dashboards, 1-minute for metrics)
- **Theme Support**: Light/dark mode toggle with persistent preference
- **Edit Mode**: Toggle between view and edit mode for dashboard configuration
- **Drill-down**: Click on chart data points to view detailed drill-down tables

### State Management

- **Zustand Store**: `useDashboardStore` for local dashboard and edit state
- **TanStack Query**: For server state management with automatic refetching
- **Optimistic Updates**: Immediate UI updates with server synchronization

## Database Schema

### Users
- Authentication credentials and profile information
- Password hashing with bcrypt
- Email uniqueness constraints

### Workspaces
- Collaborative spaces owned by users
- Unique slug generation for friendly URLs
- Owner relationship to users

### Team Memberships
- Many-to-many relationship between users and workspaces
- Role-based permissions (OWNER, ADMIN, MEMBER)
- Join tracking and audit trail

### Invitations
- Email-based invitation system
- Token-based acceptance flow
- Expiration and status tracking

### API Tokens
- Programmatic access tokens
- Permission-based access control
- Expiration and usage tracking

### Sessions
- JWT session management
- Redis caching for performance
- Automatic cleanup of expired sessions

### Connectors
- Data source connections (database, API, webhooks)
- Encrypted configuration storage
- Per-workspace isolation

### Metrics
- Query definitions tied to connectors
- Multiple metric types: number, trend, series
- Flexible data value storage using JSON

### Metric Data
- Time-series data points for metrics
- Timestamp and metadata tracking
- Indexed for efficient querying

### Dashboards
- Workspace-scoped dashboard configurations
- Layout metadata for grid positioning
- Default dashboard marker

### Dashboard Widgets
- Dashboard components with flexible positioning
- Grid-based layout (1-12 column widths, variable height)
- Widget-specific configuration (filters, time ranges, etc)

## Role-Based Access Control

### Owner
- Full control over workspace
- Can manage all members and settings
- Can delete workspace
- Cannot be removed from workspace

### Admin
- Can manage members (except owners)
- Can manage workspace settings
- Can invite new members
- Cannot delete workspace

### Member
- Read access to workspace resources
- Can view team members
- Cannot manage settings or members

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/signin` - Authenticate user
- `POST /api/auth/signout` - Sign out user
- `GET /api/auth/me` - Get current user

### Workspaces
- `GET /api/workspaces` - List user workspaces
- `POST /api/workspaces` - Create new workspace
- `GET /api/workspaces/:id` - Get specific workspace
- `PUT /api/workspaces/:id` - Update workspace
- `DELETE /api/workspaces/:id` - Delete workspace
- `GET /api/workspaces/:id/members` - List workspace members
- `PUT /api/workspaces/:id/members/:userId` - Update member role
- `DELETE /api/workspaces/:id/members/:userId` - Remove member

### Invitations
- `POST /api/invitations` - Create invitation
- `GET /api/invitations/workspace/:workspaceId` - List workspace invitations
- `GET /api/invitations/my` - Get user's invitations
- `POST /api/invitations/:token/accept` - Accept invitation
- `POST /api/invitations/:token/reject` - Reject invitation
- `DELETE /api/invitations/:id` - Cancel invitation

### API Tokens
- `GET /api/tokens` - List user API tokens
- `POST /api/tokens` - Create API token
- `GET /api/tokens/:id` - Get specific token
- `PUT /api/tokens/:id` - Update token
- `DELETE /api/tokens/:id` - Delete token
- `POST /api/tokens/:id/revoke` - Revoke token

### Connectors (Data Sources)
- `GET /api/workspaces/:workspaceId/connectors` - List workspace connectors
- `POST /api/workspaces/:workspaceId/connectors` - Create new connector
- `GET /api/workspaces/:workspaceId/connectors/:connectorId` - Get specific connector
- `PATCH /api/workspaces/:workspaceId/connectors/:connectorId` - Update connector
- `DELETE /api/workspaces/:workspaceId/connectors/:connectorId` - Delete connector

### Metrics
- `GET /api/workspaces/:workspaceId/metrics` - List all metrics
- `GET /api/workspaces/:workspaceId/metrics/:metricId` - Get specific metric
- `GET /api/workspaces/:workspaceId/metrics/:metricId/data` - Get metric data (with pagination)
- `POST /api/workspaces/:workspaceId/connectors/:connectorId/metrics` - Create metric
- `PATCH /api/workspaces/:workspaceId/metrics/:metricId` - Update metric
- `DELETE /api/workspaces/:workspaceId/metrics/:metricId` - Delete metric

### Dashboards
- `GET /api/workspaces/:workspaceId/dashboards` - List workspace dashboards
- `POST /api/workspaces/:workspaceId/dashboards` - Create new dashboard
- `GET /api/workspaces/:workspaceId/dashboards/:dashboardId` - Get dashboard with widgets
- `PATCH /api/workspaces/:workspaceId/dashboards/:dashboardId` - Update dashboard layout
- `DELETE /api/workspaces/:workspaceId/dashboards/:dashboardId` - Delete dashboard

### Dashboard Widgets
- `POST /api/workspaces/:workspaceId/dashboards/:dashboardId/widgets` - Add widget to dashboard
- `PATCH /api/workspaces/:workspaceId/widgets/:widgetId` - Update widget configuration
- `DELETE /api/workspaces/:workspaceId/widgets/:widgetId` - Remove widget from dashboard

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL
- Redis
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   # Backend
   cp packages/backend/.env.example packages/backend/.env
   # Edit packages/backend/.env with your database and Redis URLs
   ```

4. Set up the database:
   ```bash
   cd packages/backend
   npm run db:migrate
   npm run db:generate
   ```

5. Start the development servers:
   ```bash
   # Start both frontend and backend
   npm run dev
   
   # Or start individually
   npm run dev:backend  # Backend on port 3001
   npm run dev:frontend # Frontend on port 3000
   ```

### Testing

```bash
# Backend tests
cd packages/backend
npm run test

# Frontend tests
cd packages/frontend
npm run test

# E2E tests
cd packages/frontend
npm run test:e2e
```

## Security Considerations

- Passwords are hashed using bcrypt with salt rounds
- JWT tokens are stored securely and have expiration
- API tokens are generated with sufficient entropy
- Role-based access control prevents privilege escalation
- Session invalidation on sign out
- Input validation using Zod schemas
- CORS configuration for cross-origin requests

## Performance Optimizations

- Redis caching for session data
- Database query optimization with Prisma
- React Query for client-side caching
- Lazy loading of components
- Optimistic updates for better UX

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request

## License

MIT License - see LICENSE file for details.