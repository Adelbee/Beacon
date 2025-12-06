import { prisma } from '../src/utils/prisma';

beforeAll(async () => {
  // Connect to test database
  // You might want to use a separate test database
});

afterAll(async () => {
  // Clean up database connections
  await prisma.$disconnect();
});

beforeEach(async () => {
  // Clean up test data before each test
  // This is a simple cleanup - you might want more sophisticated cleanup
  await prisma.session.deleteMany();
  await prisma.apiToken.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.teamMembership.deleteMany();
  await prisma.workspace.deleteMany();
  await prisma.user.deleteMany({
    where: { email: { contains: 'test' } }
  });
});