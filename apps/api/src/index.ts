import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { createRedisClient } from './lib/redis';
import { registerRoutes } from './routes';
import { registerMiddleware } from './middleware';

const app = Fastify();

async function start() {
  try {
    // Initialize Redis
    const redis = await createRedisClient();

    // Register middleware
    await registerMiddleware(app);

    // Register plugins
    await app.register(cors, {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    });

    await app.register(helmet);

    // Register routes
    await registerRoutes(app);

    // Health check
    app.get('/health', async () => {
      return { status: 'ok', timestamp: new Date().toISOString() };
    });

    // Start server
    await app.listen({ port: 3001, host: '0.0.0.0' });

    app.log.info('Server started successfully on port 3001');

    // Graceful shutdown
    const signals = ['SIGTERM', 'SIGINT'];
    signals.forEach((signal) => {
      process.on(signal, async () => {
        app.log.info(`Received ${signal}, closing gracefully`);
        await app.close();
        await redis.quit();
        process.exit(0);
      });
    });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
