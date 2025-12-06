import fastify from 'fastify';
import cors from '@fastify/cors';
import { authRoutes } from '../src/routes/auth';
import { workspaceRoutes } from '../src/routes/workspace';
import { invitationRoutes } from '../src/routes/invitation';
import { apiTokenRoutes } from '../src/routes/apiToken';

export function buildApp() {
  const app = fastify({
    logger: false // Disable logging for tests
  });

  // Register CORS for testing
  app.register(cors, {
    origin: true,
    credentials: true
  });

  // Register routes for testing
  app.register(authRoutes, { prefix: '/api/auth' });
  app.register(workspaceRoutes, { prefix: '/api/workspaces' });
  app.register(invitationRoutes, { prefix: '/api/invitations' });
  app.register(apiTokenRoutes, { prefix: '/api/tokens' });

  // Add health check
  app.get('/health', async () => ({ status: 'ok' }));

  return app;
}