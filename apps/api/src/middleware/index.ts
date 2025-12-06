import { FastifyInstance } from 'fastify';
import { requestLoggingMiddleware } from './logging';
import { validationMiddleware } from './validation';

export async function registerMiddleware(app: FastifyInstance) {
  await requestLoggingMiddleware(app);
  await validationMiddleware(app);
}
