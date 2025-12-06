import pino from 'pino';

export function createLogger() {
  return pino(
    {
      level: process.env.LOG_LEVEL || 'info',
    },
    pino.transport({
      target: 'pino-pretty',
      options: {
        colorize: true,
        singleLine: true,
        translateTime: 'SYS:standard',
      },
    })
  );
}
