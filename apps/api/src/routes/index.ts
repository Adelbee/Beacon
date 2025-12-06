import { FastifyInstance } from 'fastify';
import { healthRoutes } from './health';
import { usersRoutes } from './users';

export async function registerRoutes(app: FastifyInstance) {
  await app.register(healthRoutes, { prefix: '/api' });
  await app.register(usersRoutes, { prefix: '/api' });
}
