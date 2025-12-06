import { prisma } from '../utils/prisma';
import { generateApiKey } from '../utils/auth';
import { ApiToken, CreateApiToken } from '../types';

export class ApiTokenService {
  async createApiToken(userId: string, tokenData: CreateApiToken): Promise<ApiToken> {
    // Check if user has access to the workspace
    const membership = await prisma.teamMembership.findUnique({
      where: {
        userId_workspaceId: {
          userId,
          workspaceId: tokenData.workspaceId
        }
      }
    });

    if (!membership) {
      throw new Error('Access denied to workspace');
    }

    const apiToken = await prisma.apiToken.create({
      data: {
        ...tokenData,
        userId,
        token: generateApiKey()
      }
    });

    return apiToken;
  }

  async getApiTokensByUser(userId: string, workspaceId?: string): Promise<ApiToken[]> {
    const where: any = { userId };
    
    if (workspaceId) {
      where.workspaceId = workspaceId;
    }

    return await prisma.apiToken.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
  }

  async getApiTokenById(tokenId: string, userId: string): Promise<ApiToken | null> {
    return await prisma.apiToken.findFirst({
      where: {
        id: tokenId,
        userId
      }
    });
  }

  async updateApiToken(tokenId: string, userId: string, updateData: Partial<ApiToken>): Promise<ApiToken> {
    const existingToken = await this.getApiTokenById(tokenId, userId);
    
    if (!existingToken) {
      throw new Error('API token not found');
    }

    return await prisma.apiToken.update({
      where: { id: tokenId },
      data: updateData
    });
  }

  async deleteApiToken(tokenId: string, userId: string): Promise<void> {
    const existingToken = await this.getApiTokenById(tokenId, userId);
    
    if (!existingToken) {
      throw new Error('API token not found');
    }

    await prisma.apiToken.delete({
      where: { id: tokenId }
    });
  }

  async validateApiToken(token: string): Promise<{ userId: string; workspaceId: string; permissions: string[] } | null> {
    const apiToken = await prisma.apiToken.findUnique({
      where: { token }
    });

    if (!apiToken) {
      return null;
    }

    // Check if token has expired
    if (apiToken.expiresAt && apiToken.expiresAt < new Date()) {
      await prisma.apiToken.delete({
        where: { id: apiToken.id }
      });
      return null;
    }

    // Update last used at
    await prisma.apiToken.update({
      where: { id: apiToken.id },
      data: { lastUsedAt: new Date() }
    });

    return {
      userId: apiToken.userId,
      workspaceId: apiToken.workspaceId,
      permissions: apiToken.permissions
    };
  }

  async revokeApiToken(tokenId: string, userId: string): Promise<void> {
    const existingToken = await this.getApiTokenById(tokenId, userId);
    
    if (!existingToken) {
      throw new Error('API token not found');
    }

    await prisma.apiToken.delete({
      where: { id: tokenId }
    });
  }
}