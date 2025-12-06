import { getPrismaClient } from '../lib/prisma';
import { createLogger } from '../lib/logger';

const logger = createLogger();

async function seed() {
  const prisma = getPrismaClient();

  try {
    logger.info('Starting database seed...');

    // Create sample users
    const users = await Promise.all([
      prisma.user.create({
        data: {
          email: 'john@example.com',
          name: 'John Doe',
        },
      }),
      prisma.user.create({
        data: {
          email: 'jane@example.com',
          name: 'Jane Smith',
        },
      }),
    ]);

    logger.info(`Successfully seeded ${users.length} users`);
  } catch (err) {
    if (err instanceof Error && err.message.includes('Unique constraint')) {
      logger.warn('Seed data already exists');
    } else {
      logger.error('Error seeding database:', err);
      process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }
}

seed();
