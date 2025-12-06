import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

export { redis };

export const cacheSession = async (token: string, userId: string, expiresIn: number = 3600): Promise<void> => {
  await redis.setex(`session:${token}`, expiresIn, userId);
};

export const getCachedSession = async (token: string): Promise<string | null> => {
  return redis.get(`session:${token}`);
};

export const deleteCachedSession = async (token: string): Promise<void> => {
  await redis.del(`session:${token}`);
};

export const cacheUserWorkspaces = async (userId: string, workspaces: any[], expiresIn: number = 300): Promise<void> => {
  await redis.setex(`user:${userId}:workspaces`, expiresIn, JSON.stringify(workspaces));
};

export const getCachedUserWorkspaces = async (userId: string): Promise<any[] | null> => {
  const cached = await redis.get(`user:${userId}:workspaces`);
  return cached ? JSON.parse(cached) : null;
};

export const invalidateUserCache = async (userId: string): Promise<void> => {
  const keys = await redis.keys(`user:${userId}:*`);
  if (keys.length > 0) {
    await redis.del(...keys);
  }
};