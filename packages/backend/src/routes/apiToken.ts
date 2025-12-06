import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ApiTokenService } from '../services/apiToken';
import { authenticate, requireWorkspaceAccess, AuthenticatedRequest } from '../middleware/auth';
import { CreateApiTokenSchema } from '../types';

const apiTokenService = new ApiTokenService();

export async function apiTokenRoutes(fastify: FastifyInstance) {
  // Apply authentication middleware to all routes
  fastify.addHook('preHandler', authenticate);

  // Create API token
  fastify.post('/', {
    schema: {
      body: CreateApiTokenSchema
    }
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const tokenData = request.body as any;
      const apiToken = await apiTokenService.createApiToken(request.user!.id, tokenData);
      return reply.status(201).send(apiToken);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Access denied to workspace') {
          return reply.status(403).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get user's API tokens
  fastify.get('/', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const workspaceId = (request.query as any).workspaceId;
      const apiTokens = await apiTokenService.getApiTokensByUser(request.user!.id, workspaceId);
      return reply.status(200).send(apiTokens);
    } catch (error) {
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get specific API token
  fastify.get('/:tokenId', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { tokenId } = request.params as { tokenId: string };
      const apiToken = await apiTokenService.getApiTokenById(tokenId, request.user!.id);
      
      if (!apiToken) {
        return reply.status(404).send({ error: 'API token not found' });
      }
      
      return reply.status(200).send(apiToken);
    } catch (error) {
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Update API token
  fastify.put('/:tokenId', {
    schema: {
      body: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          permissions: { type: 'array', items: { type: 'string' } },
          expiresAt: { type: 'string', format: 'date-time' }
        }
      }
    }
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { tokenId } = request.params as { tokenId: string };
      const updateData = request.body as any;
      const apiToken = await apiTokenService.updateApiToken(tokenId, request.user!.id, updateData);
      return reply.status(200).send(apiToken);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'API token not found') {
          return reply.status(404).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Delete API token
  fastify.delete('/:tokenId', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { tokenId } = request.params as { tokenId: string };
      await apiTokenService.deleteApiToken(tokenId, request.user!.id);
      return reply.status(204).send();
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'API token not found') {
          return reply.status(404).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Revoke API token (alias for delete)
  fastify.post('/:tokenId/revoke', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { tokenId } = request.params as { tokenId: string };
      await apiTokenService.revokeApiToken(tokenId, request.user!.id);
      return reply.status(200).send({ message: 'API token revoked successfully' });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'API token not found') {
          return reply.status(404).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });
}