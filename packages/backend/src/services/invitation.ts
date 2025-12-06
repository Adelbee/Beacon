import { prisma } from '../utils/prisma';
import { generateToken, createExpiryDate } from '../utils/auth';
import { Invitation, CreateInvitation, Role } from '../types';

export class InvitationService {
  async createInvitation(userId: string, invitationData: CreateInvitation): Promise<Invitation> {
    // Check if user has permission to invite
    const membership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: invitationData.workspaceId
        }
      }
    });

    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ADMIN')) {
      throw new Error('Only owners and admins can send invitations');
    }

    // Check if user is already a member
    const existingUser = await prisma.user.findUnique({
      where: { email: invitationData.email }
    });

    if (existingUser) {
      const existingMembership = await prisma.teamMembership.findUnique({
        where: {
          userId_workspaceId: {
            userId: existingUser.id,
            workspaceId: invitationData.workspaceId
          }
        }
      });

      if (existingMembership) {
        throw new Error('User is already a member of this workspace');
      }
    }

    // Check if there's already a pending invitation
    const existingInvitation = await prisma.invitation.findFirst({
      where: {
        email: invitationData.email,
        workspaceId: invitationData.workspaceId,
        status: 'PENDING'
      }
    });

    if (existingInvitation) {
      throw new Error('Invitation already sent and pending');
    }

    const invitation = await prisma.invitation.create({
      data: {
        ...invitationData,
        invitedById: userId,
        token: generateToken(),
        expiresAt: createExpiryDate(168), // 7 days
        role: invitationData.role || 'MEMBER'
      },
      include: {
        workspace: true,
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return invitation;
  }

  async getInvitationsByWorkspace(workspaceId: string, userId: string): Promise<Invitation[]> {
    // Check if user has permission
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

    return await prisma.invitation.findMany({
      where: { workspaceId },
      include: {
        workspace: true,
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async acceptInvitation(token: string, userId: string): Promise<void> {
    const invitation = await prisma.invitation.findUnique({
      where: { token },
      include: { workspace: true }
    });

    if (!invitation) {
      throw new Error('Invalid invitation');
    }

    if (invitation.status !== 'PENDING') {
      throw new Error('Invitation is no longer valid');
    }

    if (invitation.expiresAt < new Date()) {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED' }
      });
      throw new Error('Invitation has expired');
    }

    // Verify email matches
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user || user.email !== invitation.email) {
      throw new Error('This invitation is for a different email address');
    }

    // Check if user is already a member
    const existingMembership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: invitation.workspaceId
        }
      }
    });

    if (existingMembership) {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED' }
      });
      return;
    }

    // Add user to workspace
    await prisma.teamMembership.create({
      data: {
        userId,
        workspaceId: invitation.workspaceId,
        role: invitation.role
      }
    });

    // Update invitation status
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: 'ACCEPTED' }
    });
  }

  async rejectInvitation(token: string): Promise<void> {
    const invitation = await prisma.invitation.findUnique({
      where: { token }
    });

    if (!invitation) {
      throw new Error('Invalid invitation');
    }

    if (invitation.status !== 'PENDING') {
      throw new Error('Invitation is no longer valid');
    }

    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: 'REJECTED' }
    });
  }

  async cancelInvitation(invitationId: string, userId: string): Promise<void> {
    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId }
    });

    if (!invitation) {
      throw new Error('Invitation not found');
    }

    // Check if user has permission
    const membership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: invitation.workspaceId
        }
      }
    });

    if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ADMIN')) {
      throw new Error('Insufficient permissions');
    }

    await prisma.invitation.delete({
      where: { id: invitationId }
    });
  }

  async getUserInvitations(userId: string): Promise<Invitation[]> {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return [];
    }

    return await prisma.invitation.findMany({
      where: {
        email: user.email,
        status: 'PENDING'
      },
      include: {
        workspace: true,
        invitedBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }
}