import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { WorkspaceService } from '../services/workspace';
import { authenticate, requireWorkspaceAccess, AuthenticatedRequest } from '../middleware/auth';
import { CreateWorkspaceSchema, UpdateWorkspaceSchema } from '../types';

const workspaceService = new WorkspaceService();

export async function workspaceRoutes(fastify: FastifyInstance) {
  // Apply authentication middleware to all routes
  fastify.addHook('preHandler', authenticate);

  // Create workspace
  fastify.post('/', {
    schema: {
      body: CreateWorkspaceSchema
    }
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const workspaceData = request.body as any;
      const workspace = await workspaceService.createWorkspace(request.user!.id, workspaceData);
      return reply.status(201).send(workspace);
    } catch (error) {
      if (error instanceof Error) {
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get user's workspaces
  fastify.get('/', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const workspaces = await workspaceService.getWorkspacesByUserId(request.user!.id);
      return reply.status(200).send(workspaces);
    } catch (error) {
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get specific workspace
  fastify.get('/:workspaceId', {
    preHandler: requireWorkspaceAccess('MEMBER')
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { workspaceId } = request.params as { workspaceId: string };
      const workspace = await workspaceService.getWorkspaceById(workspaceId, request.user!.id);
      
      if (!workspace) {
        return reply.status(404).send({ error: 'Workspace not found' });
      }
      
      return reply.status(200).send(workspace);
    } catch (error) {
      if (error instanceof Error) {
        return reply.status(403).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Update workspace
  fastify.put('/:workspaceId', {
    schema: {
      body: UpdateWorkspaceSchema
    },
    preHandler: requireWorkspaceAccess('ADMIN')
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { workspaceId } = request.params as { workspaceId: string };
      const updateData = request.body as any;
      const workspace = await workspaceService.updateWorkspace(workspaceId, request.user!.id, updateData);
      return reply.status(200).send(workspace);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Insufficient permissions') {
          return reply.status(403).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Delete workspace
  fastify.delete('/:workspaceId', {
    preHandler: requireWorkspaceAccess('OWNER')
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { workspaceId } = request.params as { workspaceId: string };
      await workspaceService.deleteWorkspace(workspaceId, request.user!.id);
      return reply.status(204).send();
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Only workspace owner can delete workspace') {
          return reply.status(403).send({ error: error.message });
        }
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get workspace members
  fastify.get('/:workspaceId/members', {
    preHandler: requireWorkspaceAccess('MEMBER')
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { workspaceId } = request.params as { workspaceId: string };
      const members = await workspaceService.getWorkspaceMembers(workspaceId);
      return reply.status(200).send(members);
    } catch (error) {
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Update member role
  fastify.put('/:workspaceId/members/:userId', {
    schema: {
      body: {
        type: 'object',
        properties: {
          role: { type: 'string', enum: ['OWNER', 'ADMIN', 'MEMBER'] }
        },
        required: ['role']
      }
    },
    preHandler: requireWorkspaceAccess('OWNER')
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { workspaceId, userId } = request.params as { workspaceId: string; userId: string };
      const { role } = request.body as { role: any };
      const membership = await workspaceService.updateMemberRole(workspaceId, request.user!.id, userId, role);
      return reply.status(200).send(membership);
    } catch (error) {
      if (error instanceof Error) {
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Remove member
  fastify.delete('/:workspaceId/members/:userId', {
    preHandler: requireWorkspaceAccess('ADMIN')
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { workspaceId, userId } = request.params as { workspaceId: string; userId: string };
      await workspaceService.removeMember(workspaceId, request.user!.id, userId);
      return reply.status(204).send();
    } catch (error) {
      if (error instanceof Error) {
        return reply.status(400).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });
}