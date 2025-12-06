import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getPrismaClient } from '../lib/prisma';

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
});

type CreateUserRequest = z.infer<typeof createUserSchema>;

export async function usersRoutes(app: FastifyInstance) {
  const prisma = getPrismaClient();

  app.get<{ Params: { id: string } }>('/users/:id', async (request, reply) => {
    const { id } = request.params;
    const user = await prisma.user.findUnique({ where: { id } });

    if (!user) {
      return reply.status(404).send({ message: 'User not found' });
    }

    return user;
  });

  app.post<{ Body: CreateUserRequest }>(
    '/users',
    async (request, reply) => {
      const validatedData = createUserSchema.parse(request.body);

      try {
        const user = await prisma.user.create({
          data: validatedData,
        });

        return reply.status(201).send(user);
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('Unique constraint')
        ) {
          return reply.status(409).send({ message: 'Email already exists' });
        }

        throw error;
      }
    }
  );

  app.get('/users', async () => {
    const users = await prisma.user.findMany();
    return users;
  });
}
