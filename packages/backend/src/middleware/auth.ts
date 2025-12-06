import { FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../utils/prisma';
import { getCachedSession, deleteCachedSession } from '../utils/redis';
import { User } from '../types';

export interface AuthenticatedRequest extends FastifyRequest {
  user?: User;
  workspace?: string;
}

export const authenticate = async (request: AuthenticatedRequest, reply: FastifyReply) => {
  try {
    const authHeader = request.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return reply.status(401).send({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    
    // Check Redis cache first
    const cachedUserId = await getCachedSession(token);
    
    if (!cachedUserId) {
      // Check database if not in cache
      const session = await prisma.session.findUnique({
        where: { token },
        include: { user: true }
      });

      if (!session || session.expiresAt < new Date()) {
        return reply.status(401).send({ error: 'Invalid or expired token' });
      }

      if (session.expiresAt < new Date()) {
        await prisma.session.delete({ where: { id: session.id } });
        return reply.status(401).send({ error: 'Token expired' });
      }

      request.user = session.user;
    } else {
      const user = await prisma.user.findUnique({
        where: { id: cachedUserId }
      });

      if (!user) {
        await deleteCachedSession(token);
        return reply.status(401).send({ error: 'User not found' });
      }

      request.user = user;
    }

    // Remove password from user object
    if (request.user) {
      const { password, ...userWithoutPassword } = request.user as any;
      request.user = userWithoutPassword;
    }
  } catch (error) {
    console.error('Authentication error:', error);
    return reply.status(500).send({ error: 'Internal server error' });
  }
};

export const requireWorkspaceAccess = (requiredRole: 'OWNER' | 'ADMIN' | 'MEMBER' = 'MEMBER') => {
  return async (request: AuthenticatedRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({ error: 'Authentication required' });
    }

    const workspaceId = request.params.workspaceId as string || request.body.workspaceId as string;
    
    if (!workspaceId) {
      return reply.status(400).send({ error: 'Workspace ID required' });
    }

    try {
      const membership = await prisma.teamMembership.findUnique({
        where: {
          userId_workspaceId: {
            userId: request.user.id,
            workspaceId
          }
        }
      });

      if (!membership) {
        return reply.status(403).send({ error: 'Access denied to workspace' });
      }

      // Role hierarchy: OWNER > ADMIN > MEMBER
      const roleHierarchy = { OWNER: 3, ADMIN: 2, MEMBER: 1 };
      const userRoleLevel = roleHierarchy[membership.role];
      const requiredRoleLevel = roleHierarchy[requiredRole];

      if (userRoleLevel < requiredRoleLevel) {
        return reply.status(403).send({ error: 'Insufficient permissions' });
      }

      request.workspace = workspaceId;
    } catch (error) {
      console.error('Workspace access check error:', error);
      return reply.status(500).send({ error: 'Internal server error' });
    }
  };
};