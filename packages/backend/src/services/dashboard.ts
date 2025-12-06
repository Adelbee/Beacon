import { PrismaClient } from '@prisma/client'
import Redis from 'ioredis'

export class DashboardService {
  constructor(
    private prisma: PrismaClient,
    private redis: Redis
  ) {}

  async getDashboards(workspaceId: string) {
    const cacheKey = `dashboards:${workspaceId}`
    const cached = await this.redis.get(cacheKey)
    if (cached) {
      return JSON.parse(cached)
    }

    const dashboards = await this.prisma.dashboard.findMany({
      where: { workspaceId },
      include: {
        widgets: {
          include: {
            metric: true,
          },
        },
      },
    })

    await this.redis.setex(cacheKey, 300, JSON.stringify(dashboards))
    return dashboards
  }

  async getDashboard(id: string, workspaceId: string) {
    const cacheKey = `dashboard:${id}`
    const cached = await this.redis.get(cacheKey)
    if (cached) {
      return JSON.parse(cached)
    }

    const dashboard = await this.prisma.dashboard.findUnique({
      where: { id },
      include: {
        widgets: {
          include: {
            metric: true,
          },
        },
      },
    })

    if (!dashboard || dashboard.workspaceId !== workspaceId) {
      return null
    }

    await this.redis.setex(cacheKey, 300, JSON.stringify(dashboard))
    return dashboard
  }

  async createDashboard(
    workspaceId: string,
    data: {
      name: string
      description?: string
      isDefault?: boolean
    }
  ) {
    const dashboard = await this.prisma.dashboard.create({
      data: {
        ...data,
        workspaceId,
        layout: {},
      },
      include: {
        widgets: true,
      },
    })

    await this.invalidateDashboardCache(workspaceId)
    return dashboard
  }

  async updateDashboard(
    id: string,
    workspaceId: string,
    data: {
      name?: string
      description?: string
      layout?: Record<string, any>
      isDefault?: boolean
    }
  ) {
    const dashboard = await this.prisma.dashboard.findUnique({
      where: { id },
    })

    if (!dashboard || dashboard.workspaceId !== workspaceId) {
      throw new Error('Dashboard not found')
    }

    const updated = await this.prisma.dashboard.update({
      where: { id },
      data,
      include: {
        widgets: {
          include: {
            metric: true,
          },
        },
      },
    })

    await this.invalidateDashboardCache(workspaceId)
    return updated
  }

  async deleteDashboard(id: string, workspaceId: string) {
    const dashboard = await this.prisma.dashboard.findUnique({
      where: { id },
    })

    if (!dashboard || dashboard.workspaceId !== workspaceId) {
      throw new Error('Dashboard not found')
    }

    await this.prisma.dashboard.delete({
      where: { id },
    })

    await this.invalidateDashboardCache(workspaceId)
  }

  async addWidget(
    dashboardId: string,
    workspaceId: string,
    data: {
      metricId?: string
      type: string
      title: string
      description?: string
      position: number
      width: number
      height: number
      config: Record<string, any>
    }
  ) {
    const dashboard = await this.prisma.dashboard.findUnique({
      where: { id: dashboardId },
    })

    if (!dashboard || dashboard.workspaceId !== workspaceId) {
      throw new Error('Dashboard not found')
    }

    const widget = await this.prisma.dashboardWidget.create({
      data: {
        ...data,
        dashboardId,
      },
      include: {
        metric: true,
      },
    })

    await this.invalidateDashboardCache(workspaceId)
    return widget
  }

  async updateWidget(
    widgetId: string,
    workspaceId: string,
    data: {
      title?: string
      description?: string
      position?: number
      width?: number
      height?: number
      config?: Record<string, any>
    }
  ) {
    const widget = await this.prisma.dashboardWidget.findUnique({
      where: { id: widgetId },
      include: { dashboard: true },
    })

    if (!widget || widget.dashboard.workspaceId !== workspaceId) {
      throw new Error('Widget not found')
    }

    const updated = await this.prisma.dashboardWidget.update({
      where: { id: widgetId },
      data,
      include: {
        metric: true,
      },
    })

    await this.invalidateDashboardCache(workspaceId)
    return updated
  }

  async deleteWidget(widgetId: string, workspaceId: string) {
    const widget = await this.prisma.dashboardWidget.findUnique({
      where: { id: widgetId },
      include: { dashboard: true },
    })

    if (!widget || widget.dashboard.workspaceId !== workspaceId) {
      throw new Error('Widget not found')
    }

    await this.prisma.dashboardWidget.delete({
      where: { id: widgetId },
    })

    await this.invalidateDashboardCache(workspaceId)
  }

  private async invalidateDashboardCache(workspaceId: string) {
    const keys = await this.redis.keys(`dashboard*:${workspaceId}`)
    if (keys.length > 0) {
      await this.redis.del(...keys)
    }
  }
}
