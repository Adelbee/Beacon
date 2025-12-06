import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from '../services/auth';
import { CreateUserSchema, LoginSchema, AuthResponseSchema } from '../types';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';

const authService = new AuthService();

export async function authRoutes(fastify: FastifyInstance) {
  // Sign up
  fastify.post('/signup', {
    schema: {
      body: CreateUserSchema,
      response: {
        200: AuthResponseSchema
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const userData = request.body as any;
      const result = await authService.signUp(userData);
      return reply.status(201).send(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'User already exists') {
          return reply.status(409).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Sign in
  fastify.post('/signin', {
    schema: {
      body: LoginSchema,
      response: {
        200: AuthResponseSchema
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const loginData = request.body as any;
      const result = await authService.signIn(loginData);
      return reply.status(200).send(result);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Invalid credentials') {
          return reply.status(401).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Sign out
  fastify.post('/signout', {
    preHandler: async (request, reply) => {
      const authHeader = request.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({ error: 'No token provided' });
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = request.headers.authorization!;
      const token = authHeader.substring(7);
      await authService.signOut(token);
      return reply.status(200).send({ message: 'Signed out successfully' });
    } catch (error) {
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get current user
  fastify.get('/me', {
    preHandler: async (request, reply) => {
      const authHeader = request.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return reply.status(401).send({ error: 'No token provided' });
      }

      const token = authHeader.substring(7);
      try {
        const user = await authService.getUserById((request as any).user?.id || '');
        if (!user) {
          return reply.status(401).send({ error: 'Invalid token' });
        }
        (request as any).user = user;
      } catch (error) {
        return reply.status(401).send({ error: 'Invalid token' });
      }
    }
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      return reply.status(200).send({ user: (request as any).user });
    } catch (error) {
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // OAuth placeholder routes
  fastify.get('/oauth/google', async (request: FastifyRequest, reply: FastifyReply) => {
    return reply.status(501).send({ message: 'Google OAuth not implemented yet' });
  });

  fastify.get('/oauth/github', async (request: FastifyRequest, reply: FastifyReply) => {
    return reply.status(501).send({ message: 'GitHub OAuth not implemented yet' });
  });
}