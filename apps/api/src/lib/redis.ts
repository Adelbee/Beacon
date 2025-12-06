import { createClient } from 'redis';

export async function createRedisClient(): Promise<any> {
  const client = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  });

  client.on('error', (err) => {
    console.error('Redis client error', err);
  });

  client.on('connect', () => {
    console.log('Redis client connected');
  });

  await client.connect();

  return client;
}
