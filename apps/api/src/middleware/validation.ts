import { FastifyInstance } from 'fastify';

export async function validationMiddleware(app: FastifyInstance) {
  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);

    const status = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';

    reply.status(status).send({
      statusCode: status,
      message,
      error: process.env.NODE_ENV === 'development' ? error : undefined,
    });
  });
}
