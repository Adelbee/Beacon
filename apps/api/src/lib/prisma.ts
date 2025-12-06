import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient;

export function getPrismaClient() {
  if (!prisma) {
    prisma = new PrismaClient({
      log: ['info', 'warn', 'error'],
    });

    process.on('exit', async () => {
      await prisma.$disconnect();
    });
  }

  return prisma;
}
