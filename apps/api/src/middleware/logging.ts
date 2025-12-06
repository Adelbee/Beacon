import { FastifyInstance, FastifyRequest } from 'fastify';

declare global {
  namespace Express {
    interface Request {
      startTime?: number;
    }
  }
}

export async function requestLoggingMiddleware(app: FastifyInstance) {
  app.addHook('onRequest', async (request: FastifyRequest) => {
    (request as any).startTime = Date.now();
  });

  app.addHook('onResponse', async (request: FastifyRequest, reply) => {
    const duration = Date.now() - ((request as any).startTime || Date.now());
    app.log.info(
      {
        method: request.method,
        url: request.url,
        statusCode: reply.statusCode,
        duration: `${duration}ms`,
      },
      'Request completed'
    );
  });
}
