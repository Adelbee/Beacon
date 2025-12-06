import { prisma } from '../utils/prisma';
import { generateSlug, generateToken, createExpiryDate } from '../utils/auth';
import { cacheUserWorkspaces, invalidateUserCache } from '../utils/redis';
import { 
  Workspace, 
  CreateWorkspace, 
  UpdateWorkspace, 
  TeamMembership,
  CreateInvitation,
  Invitation,
  ApiToken,
  CreateApiToken,
  Role
} from '../types';

export class WorkspaceService {
  async createWorkspace(userId: string, workspaceData: CreateWorkspace): Promise<Workspace> {
    const slug = generateSlug(workspaceData.name);
    
    // Ensure slug is unique
    let uniqueSlug = slug;
    let counter = 1;
    while (await prisma.workspace.findUnique({ where: { slug: uniqueSlug } })) {
      uniqueSlug = `${slug}-${counter}`;
      counter++;
    }

    const workspace = await prisma.workspace.create({
      data: {
        ...workspaceData,
        slug: uniqueSlug,
        ownerId: userId
      }
    });

    // Add owner as team member
    await prisma.teamMembership.create({
      data: {
        userId,
        workspaceId: workspace.id,
        role: 'OWNER'
      }
    });

    await invalidateUserCache(userId);
    
    return workspace;
  }

  async getWorkspacesByUserId(userId: string): Promise<Workspace[]> {
    // Try cache first
    const cached = await cacheUserWorkspaces(userId);
    if (cached) {
      return cached;
    }

    const workspaces = await prisma.workspace.findMany({
      where: {
        OR: [
          { ownerId: userId },
          {
            teamMemberships: {
              some: { userId }
            }
          }
        ]
      },
      orderBy: { updatedAt: 'desc' }
    });

    await cacheUserWorkspaces(userId, workspaces);
    return workspaces;
  }

  async getWorkspaceById(workspaceId: string, userId: string): Promise<Workspace | null> {
    const membership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId
        }
      }
    });

    if (!membership) {
      return null;
    }

    return await prisma.workspace.findUnique({
      where: { id: workspaceId }
    });
  }

  async updateWorkspace(workspaceId: string, userId: string, updateData: UpdateWorkspace): Promise<Workspace> {
    // Check if user has permission (OWNER or ADMIN)
    const membership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId
        }
      }
    });

    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ADMIN')) {
      throw new Error('Insufficient permissions');
    }

    const workspace = await prisma.workspace.update({
      where: { id: workspaceId },
      data: updateData
    });

    await invalidateUserCache(userId);
    return workspace;
  }

  async deleteWorkspace(workspaceId: string, userId: string): Promise<void> {
    // Only owner can delete workspace
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId }
    });

    if (!workspace || workspace.ownerId !== userId) {
      throw new Error('Only workspace owner can delete workspace');
    }

    await prisma.workspace.delete({
      where: { id: workspaceId }
    });

    await invalidateUserCache(userId);
  }

  async getWorkspaceMembers(workspaceId: string): Promise<TeamMembership[]> {
    return await prisma.teamMembership.findMany({
      where: { workspaceId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatarUrl: true
          }
        }
      }
    });
  }

  async updateMemberRole(workspaceId: string, userId: string, targetUserId: string, role: Role): Promise<TeamMembership> {
    // Check permissions
    const membership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId
        }
      }
    });

    if (!membership) {
      throw new Error('Access denied');
    }

    // Only OWNER can update roles, and can't demote themselves from OWNER
    if (membership.role !== 'OWNER') {
      throw new Error('Only workspace owners can update member roles');
    }

    if (userId === targetUserId && role !== 'OWNER') {
      throw new Error('Cannot change your own role from OWNER');
    }

    const updatedMembership = await prisma.teamMembership.update({
      where: {
        userId_workspaceId: {
          userId: targetUserId,
          workspaceId
        }
      },
      data: { role }
    });

    await invalidateUserCache(targetUserId);
    return updatedMembership;
  }

  async removeMember(workspaceId: string, userId: string, targetUserId: string): Promise<void> {
    // Check permissions
    const membership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId
        }
      }
    });

    if (!membership) {
      throw new Error('Access denied');
    }

    // OWNER can remove anyone except themselves, ADMIN can remove MEMBERS
    if (membership.role === 'OWNER') {
      if (userId === targetUserId) {
        throw new Error('Workspace owners cannot remove themselves. Transfer ownership first.');
      }
    } else if (membership.role === 'ADMIN') {
      const targetMembership = await prisma.teamMembership.findUnique({
        where: {
          userId_workspaceId: {
            userId: targetUserId,
            workspaceId
          }
        }
      });

      if (!targetMembership || targetMembership.role !== 'MEMBER') {
        throw new Error('Admins can only remove members');
      }
    } else {
      throw new Error('Insufficient permissions');
    }

    await prisma.teamMembership.delete({
      where: {
        userId_workspaceId: {
          userId: targetUserId,
          workspaceId
        }
      }
    });

    await invalidateUserCache(targetUserId);
  }
}