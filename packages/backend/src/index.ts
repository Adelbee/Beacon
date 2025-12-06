import fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import redis from '@fastify/redis';
import session from '@fastify/session';

import { authRoutes } from './routes/auth';
import { workspaceRoutes } from './routes/workspace';
import { invitationRoutes } from './routes/invitation';
import { apiTokenRoutes } from './routes/apiToken';
import { dashboardRoutes } from './routes/dashboard';
import { metricsRoutes } from './routes/metrics';
import { connectorRoutes } from './routes/connector';

const server = fastify({
  logger: true
});

// Register plugins
server.register(cors, {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
});

server.register(jwt, {
  secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key'
});

server.register(redis, {
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

server.register(session, {
  secret: process.env.SESSION_SECRET || 'your-super-secret-session-key',
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax'
  }
});

// Register routes
server.register(authRoutes, { prefix: '/api/auth' });
server.register(workspaceRoutes, { prefix: '/api/workspaces' });
server.register(invitationRoutes, { prefix: '/api/invitations' });
server.register(apiTokenRoutes, { prefix: '/api/tokens' });
server.register(dashboardRoutes, { prefix: '/api' });
server.register(metricsRoutes, { prefix: '/api' });
server.register(connectorRoutes, { prefix: '/api' });

// Health check endpoint
server.get('/health', async (request, reply) => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Root endpoint
server.get('/', async (request, reply) => {
  return { 
    message: 'Auth Workspace Core API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      workspaces: '/api/workspaces',
      invitations: '/api/invitations',
      tokens: '/api/tokens'
    }
  };
});

// Error handler
server.setErrorHandler((error, request, reply) => {
  server.log.error(error);
  
  if (error.validation) {
    reply.status(400).send({
      error: 'Validation Error',
      details: error.validation
    });
    return;
  }

  reply.status(500).send({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3001', 10);
    const host = '0.0.0.0';
    
    await server.listen({ port, host });
    server.log.info(`Server listening on http://${host}:${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGINT', async () => {
  server.log.info('Shutting down gracefully...');
  await server.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  server.log.info('Shutting down gracefully...');
  await server.close();
  process.exit(0);
});

if (require.main === module) {
  start();
}

export default server;