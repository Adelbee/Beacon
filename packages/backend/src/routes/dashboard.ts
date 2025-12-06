import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { DashboardService } from '../services/dashboard'
import { MetricsService } from '../services/metrics'
import { getPrisma } from '../utils/prisma'
import { getRedis } from '../utils/redis'

const dashboardSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  isDefault: z.boolean().optional(),
})

const widgetSchema = z.object({
  metricId: z.string().optional(),
  type: z.enum(['card', 'line_chart', 'bar_chart', 'table']),
  title: z.string().min(1),
  description: z.string().optional(),
  position: z.number().int().min(0),
  width: z.number().int().min(1).max(12),
  height: z.number().int().min(1),
  config: z.record(z.any()).optional().default({}),
})

export async function dashboardRoutes(app: FastifyInstance) {
  const prisma = getPrisma()
  const redis = getRedis()
  const dashboardService = new DashboardService(prisma, redis)
  const metricsService = new MetricsService(prisma, redis)

  app.get<{ Params: { workspaceId: string } }>(
    '/workspaces/:workspaceId/dashboards',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId } = req.params as { workspaceId: string }

      // Verify workspace access
      const workspace = await prisma.workspace.findUnique({
        where: { id: workspaceId },
      })

      if (!workspace) {
        return reply.code(404).send({ error: 'Workspace not found' })
      }

      const dashboards = await dashboardService.getDashboards(workspaceId)
      reply.send(dashboards)
    }
  )

  app.get<{ Params: { workspaceId: string; dashboardId: string } }>(
    '/workspaces/:workspaceId/dashboards/:dashboardId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, dashboardId } = req.params as {
        workspaceId: string
        dashboardId: string
      }

      const dashboard = await dashboardService.getDashboard(
        dashboardId,
        workspaceId
      )

      if (!dashboard) {
        return reply.code(404).send({ error: 'Dashboard not found' })
      }

      reply.send(dashboard)
    }
  )

  app.post<{ Params: { workspaceId: string }; Body: unknown }>(
    '/workspaces/:workspaceId/dashboards',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId } = req.params as { workspaceId: string }
      const body = req.body

      const validated = dashboardSchema.parse(body)
      const dashboard = await dashboardService.createDashboard(
        workspaceId,
        validated
      )

      reply.code(201).send(dashboard)
    }
  )

  app.patch<{
    Params: { workspaceId: string; dashboardId: string }
    Body: unknown
  }>(
    '/workspaces/:workspaceId/dashboards/:dashboardId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, dashboardId } = req.params as {
        workspaceId: string
        dashboardId: string
      }
      const body = req.body

      const validated = dashboardSchema.partial().parse(body)
      const dashboard = await dashboardService.updateDashboard(
        dashboardId,
        workspaceId,
        validated
      )

      reply.send(dashboard)
    }
  )

  app.delete<{ Params: { workspaceId: string; dashboardId: string } }>(
    '/workspaces/:workspaceId/dashboards/:dashboardId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, dashboardId } = req.params as {
        workspaceId: string
        dashboardId: string
      }

      await dashboardService.deleteDashboard(dashboardId, workspaceId)
      reply.code(204).send()
    }
  )

  app.post<{
    Params: { workspaceId: string; dashboardId: string }
    Body: unknown
  }>(
    '/workspaces/:workspaceId/dashboards/:dashboardId/widgets',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, dashboardId } = req.params as {
        workspaceId: string
        dashboardId: string
      }
      const body = req.body

      const validated = widgetSchema.parse(body)
      const widget = await dashboardService.addWidget(
        dashboardId,
        workspaceId,
        validated
      )

      reply.code(201).send(widget)
    }
  )

  app.patch<{
    Params: { workspaceId: string; widgetId: string }
    Body: unknown
  }>(
    '/workspaces/:workspaceId/widgets/:widgetId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, widgetId } = req.params as {
        workspaceId: string
        widgetId: string
      }
      const body = req.body

      const validated = widgetSchema.partial().parse(body)
      const widget = await dashboardService.updateWidget(
        widgetId,
        workspaceId,
        validated
      )

      reply.send(widget)
    }
  )

  app.delete<{ Params: { workspaceId: string; widgetId: string } }>(
    '/workspaces/:workspaceId/widgets/:widgetId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, widgetId } = req.params as {
        workspaceId: string
        widgetId: string
      }

      await dashboardService.deleteWidget(widgetId, workspaceId)
      reply.code(204).send()
    }
  )
}
