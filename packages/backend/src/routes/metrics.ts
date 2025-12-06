import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { MetricsService } from '../services/metrics'
import { getPrisma } from '../utils/prisma'
import { getRedis } from '../utils/redis'

const metricSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  query: z.string().min(1),
  type: z.enum(['number', 'trend', 'series']),
})

export async function metricsRoutes(app: FastifyInstance) {
  const prisma = getPrisma()
  const redis = getRedis()
  const metricsService = new MetricsService(prisma, redis)

  app.get<{ Params: { workspaceId: string } }>(
    '/workspaces/:workspaceId/metrics',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId } = req.params as { workspaceId: string }

      const workspace = await prisma.workspace.findUnique({
        where: { id: workspaceId },
      })

      if (!workspace) {
        return reply.code(404).send({ error: 'Workspace not found' })
      }

      const metrics = await metricsService.getMetrics(workspaceId)
      reply.send(metrics)
    }
  )

  app.get<{ Params: { workspaceId: string; metricId: string } }>(
    '/workspaces/:workspaceId/metrics/:metricId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, metricId } = req.params as {
        workspaceId: string
        metricId: string
      }

      const metric = await metricsService.getMetric(metricId, workspaceId)

      if (!metric) {
        return reply.code(404).send({ error: 'Metric not found' })
      }

      reply.send(metric)
    }
  )

  app.get<{
    Params: { workspaceId: string; metricId: string }
    Querystring: { limit?: number; offset?: number }
  }>(
    '/workspaces/:workspaceId/metrics/:metricId/data',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, metricId } = req.params as {
        workspaceId: string
        metricId: string
      }
      const { limit, offset } = req.query as {
        limit?: number
        offset?: number
      }

      const data = await metricsService.getMetricData(metricId, workspaceId, {
        limit,
        offset,
      })

      reply.send(data)
    }
  )

  app.post<{
    Params: { workspaceId: string; connectorId: string }
    Body: unknown
  }>(
    '/workspaces/:workspaceId/connectors/:connectorId/metrics',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, connectorId } = req.params as {
        workspaceId: string
        connectorId: string
      }
      const body = req.body

      const validated = metricSchema.parse(body)
      const metric = await metricsService.createMetric(
        workspaceId,
        connectorId,
        validated
      )

      reply.code(201).send(metric)
    }
  )

  app.patch<{
    Params: { workspaceId: string; metricId: string }
    Body: unknown
  }>(
    '/workspaces/:workspaceId/metrics/:metricId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, metricId } = req.params as {
        workspaceId: string
        metricId: string
      }
      const body = req.body

      const validated = metricSchema.partial().parse(body)
      const metric = await metricsService.updateMetric(
        metricId,
        workspaceId,
        validated
      )

      reply.send(metric)
    }
  )

  app.delete<{ Params: { workspaceId: string; metricId: string } }>(
    '/workspaces/:workspaceId/metrics/:metricId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, metricId } = req.params as {
        workspaceId: string
        metricId: string
      }

      await metricsService.deleteMetric(metricId, workspaceId)
      reply.code(204).send()
    }
  )
}
