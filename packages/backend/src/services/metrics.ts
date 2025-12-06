import { PrismaClient } from '@prisma/client'
import Redis from 'ioredis'

export class MetricsService {
  constructor(
    private prisma: PrismaClient,
    private redis: Redis
  ) {}

  async getMetrics(workspaceId: string) {
    const cacheKey = `metrics:${workspaceId}`
    const cached = await this.redis.get(cacheKey)
    if (cached) {
      return JSON.parse(cached)
    }

    const metrics = await this.prisma.metric.findMany({
      where: { workspaceId },
      include: {
        connector: true,
        data: {
          orderBy: { timestamp: 'desc' },
          take: 100,
        },
      },
    })

    await this.redis.setex(cacheKey, 300, JSON.stringify(metrics))
    return metrics
  }

  async getMetric(id: string, workspaceId: string) {
    const cacheKey = `metric:${id}`
    const cached = await this.redis.get(cacheKey)
    if (cached) {
      return JSON.parse(cached)
    }

    const metric = await this.prisma.metric.findUnique({
      where: { id },
      include: {
        connector: true,
        data: {
          orderBy: { timestamp: 'desc' },
          take: 100,
        },
      },
    })

    if (!metric || metric.workspaceId !== workspaceId) {
      return null
    }

    await this.redis.setex(cacheKey, 300, JSON.stringify(metric))
    return metric
  }

  async getMetricData(
    metricId: string,
    workspaceId: string,
    options?: {
      limit?: number
      offset?: number
      startDate?: Date
      endDate?: Date
    }
  ) {
    const metric = await this.prisma.metric.findUnique({
      where: { id: metricId },
    })

    if (!metric || metric.workspaceId !== workspaceId) {
      throw new Error('Metric not found')
    }

    const cacheKey = `metric:data:${metricId}:${JSON.stringify(options || {})}`
    const cached = await this.redis.get(cacheKey)
    if (cached) {
      return JSON.parse(cached)
    }

    const where: any = { metricId }
    if (options?.startDate || options?.endDate) {
      where.timestamp = {}
      if (options.startDate) {
        where.timestamp.gte = options.startDate
      }
      if (options.endDate) {
        where.timestamp.lte = options.endDate
      }
    }

    const data = await this.prisma.metricData.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: options?.limit || 100,
      skip: options?.offset || 0,
    })

    await this.redis.setex(cacheKey, 60, JSON.stringify(data))
    return data
  }

  async createMetric(
    workspaceId: string,
    connectorId: string,
    data: {
      name: string
      description?: string
      query: string
      type: string
    }
  ) {
    const connector = await this.prisma.connector.findUnique({
      where: { id: connectorId },
    })

    if (!connector || connector.workspaceId !== workspaceId) {
      throw new Error('Connector not found')
    }

    const metric = await this.prisma.metric.create({
      data: {
        ...data,
        connectorId,
        workspaceId,
      },
      include: {
        connector: true,
      },
    })

    await this.invalidateMetricsCache(workspaceId)
    return metric
  }

  async updateMetric(
    id: string,
    workspaceId: string,
    data: {
      name?: string
      description?: string
      query?: string
      type?: string
    }
  ) {
    const metric = await this.prisma.metric.findUnique({
      where: { id },
    })

    if (!metric || metric.workspaceId !== workspaceId) {
      throw new Error('Metric not found')
    }

    const updated = await this.prisma.metric.update({
      where: { id },
      data,
      include: {
        connector: true,
      },
    })

    await this.invalidateMetricsCache(workspaceId)
    return updated
  }

  async addMetricData(
    metricId: string,
    workspaceId: string,
    value: any,
    metadata?: Record<string, any>
  ) {
    const metric = await this.prisma.metric.findUnique({
      where: { id: metricId },
    })

    if (!metric || metric.workspaceId !== workspaceId) {
      throw new Error('Metric not found')
    }

    const data = await this.prisma.metricData.create({
      data: {
        metricId,
        value,
        metadata,
      },
    })

    await this.redis.del(`metric:${metricId}`)
    return data
  }

  async deleteMetric(id: string, workspaceId: string) {
    const metric = await this.prisma.metric.findUnique({
      where: { id },
    })

    if (!metric || metric.workspaceId !== workspaceId) {
      throw new Error('Metric not found')
    }

    await this.prisma.metric.delete({
      where: { id },
    })

    await this.invalidateMetricsCache(workspaceId)
  }

  private async invalidateMetricsCache(workspaceId: string) {
    const keys = await this.redis.keys(`metric*:${workspaceId}`)
    if (keys.length > 0) {
      await this.redis.del(...keys)
    }
  }
}
