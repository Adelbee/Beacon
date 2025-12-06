import { FastifyInstance } from 'fastify';
import { healthRoutes } from './health';
import { usersRoutes } from './users';
import { kpisRoutes } from './kpis';
import { alertsRoutes } from './alerts';

export async function registerRoutes(app: FastifyInstance) {
  await app.register(healthRoutes, { prefix: '/api' });
  await app.register(usersRoutes, { prefix: '/api' });
  await app.register(kpisRoutes, { prefix: '/api' });
  await app.register(alertsRoutes, { prefix: '/api' });
}
