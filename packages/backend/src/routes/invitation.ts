import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { InvitationService } from '../services/invitation';
import { authenticate, requireWorkspaceAccess, AuthenticatedRequest } from '../middleware/auth';
import { CreateInvitationSchema } from '../types';

const invitationService = new InvitationService();

export async function invitationRoutes(fastify: FastifyInstance) {
  // Apply authentication middleware to all routes
  fastify.addHook('preHandler', authenticate);

  // Create invitation
  fastify.post('/', {
    schema: {
      body: CreateInvitationSchema
    }
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const invitationData = request.body as any;
      const invitation = await invitationService.createInvitation(request.user!.id, invitationData);
      return reply.status(201).send(invitation);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Only owners and admins can send invitations' || 
            error.message === 'User is already a member of this workspace' ||
            error.message === 'Invitation already sent and pending') {
          return reply.status(400).send({ error: error.message });
        }
        return reply.status(500).send({ error: 'Internal server error' });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get workspace invitations
  fastify.get('/workspace/:workspaceId', {
    preHandler: requireWorkspaceAccess('ADMIN')
  }, async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { workspaceId } = request.params as { workspaceId: string };
      const invitations = await invitationService.getInvitationsByWorkspace(workspaceId, request.user!.id);
      return reply.status(200).send(invitations);
    } catch (error) {
      if (error instanceof Error) {
        return reply.status(403).send({ error: error.message });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Get user's invitations
  fastify.get('/my', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const invitations = await invitationService.getUserInvitations(request.user!.id);
      return reply.status(200).send(invitations);
    } catch (error) {
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Accept invitation
  fastify.post('/:token/accept', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { token } = request.params as { token: string };
      await invitationService.acceptInvitation(token, request.user!.id);
      return reply.status(200).send({ message: 'Invitation accepted successfully' });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Invalid invitation' ||
            error.message === 'Invitation has expired' ||
            error.message === 'This invitation is for a different email address') {
          return reply.status(400).send({ error: error.message });
        }
        return reply.status(500).send({ error: 'Internal server error' });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Reject invitation
  fastify.post('/:token/reject', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { token } = request.params as { token: string };
      await invitationService.rejectInvitation(token);
      return reply.status(200).send({ message: 'Invitation rejected' });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Invalid invitation' ||
            error.message === 'Invitation is no longer valid') {
          return reply.status(400).send({ error: error.message });
        }
        return reply.status(500).send({ error: 'Internal server error' });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });

  // Cancel invitation
  fastify.delete('/:invitationId', async (request: AuthenticatedRequest, reply: FastifyReply) => {
    try {
      const { invitationId } = request.params as { invitationId: string };
      await invitationService.cancelInvitation(invitationId, request.user!.id);
      return reply.status(204).send();
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Invitation not found' ||
            error.message === 'Insufficient permissions') {
          return reply.status(400).send({ error: error.message });
        }
        return reply.status(500).send({ error: 'Internal server error' });
      }
      return reply.status(500).send({ error: 'Internal server error' });
    }
  });
}