import { PrismaClient } from '@prisma/client'
import Redis from 'ioredis'

export class ConnectorService {
  constructor(
    private prisma: PrismaClient,
    private redis: Redis
  ) {}

  async getConnectors(workspaceId: string) {
    const cacheKey = `connectors:${workspaceId}`
    const cached = await this.redis.get(cacheKey)
    if (cached) {
      return JSON.parse(cached)
    }

    const connectors = await this.prisma.connector.findMany({
      where: { workspaceId },
      include: {
        metrics: true,
      },
    })

    await this.redis.setex(cacheKey, 300, JSON.stringify(connectors))
    return connectors
  }

  async getConnector(id: string, workspaceId: string) {
    const cacheKey = `connector:${id}`
    const cached = await this.redis.get(cacheKey)
    if (cached) {
      return JSON.parse(cached)
    }

    const connector = await this.prisma.connector.findUnique({
      where: { id },
      include: {
        metrics: true,
      },
    })

    if (!connector || connector.workspaceId !== workspaceId) {
      return null
    }

    await this.redis.setex(cacheKey, 300, JSON.stringify(connector))
    return connector
  }

  async createConnector(
    workspaceId: string,
    data: {
      name: string
      type: string
      config: Record<string, any>
    }
  ) {
    const connector = await this.prisma.connector.create({
      data: {
        ...data,
        workspaceId,
      },
      include: {
        metrics: true,
      },
    })

    await this.invalidateConnectorsCache(workspaceId)
    return connector
  }

  async updateConnector(
    id: string,
    workspaceId: string,
    data: {
      name?: string
      type?: string
      config?: Record<string, any>
    }
  ) {
    const connector = await this.prisma.connector.findUnique({
      where: { id },
    })

    if (!connector || connector.workspaceId !== workspaceId) {
      throw new Error('Connector not found')
    }

    const updated = await this.prisma.connector.update({
      where: { id },
      data,
      include: {
        metrics: true,
      },
    })

    await this.invalidateConnectorsCache(workspaceId)
    return updated
  }

  async deleteConnector(id: string, workspaceId: string) {
    const connector = await this.prisma.connector.findUnique({
      where: { id },
    })

    if (!connector || connector.workspaceId !== workspaceId) {
      throw new Error('Connector not found')
    }

    await this.prisma.connector.delete({
      where: { id },
    })

    await this.invalidateConnectorsCache(workspaceId)
  }

  private async invalidateConnectorsCache(workspaceId: string) {
    const keys = await this.redis.keys(`connector*:${workspaceId}`)
    if (keys.length > 0) {
      await this.redis.del(...keys)
    }
  }
}
