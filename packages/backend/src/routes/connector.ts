import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import { ConnectorService } from '../services/connector'
import { getPrisma } from '../utils/prisma'
import { getRedis } from '../utils/redis'

const connectorSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  config: z.record(z.any()),
})

export async function connectorRoutes(app: FastifyInstance) {
  const prisma = getPrisma()
  const redis = getRedis()
  const connectorService = new ConnectorService(prisma, redis)

  app.get<{ Params: { workspaceId: string } }>(
    '/workspaces/:workspaceId/connectors',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId } = req.params as { workspaceId: string }

      const workspace = await prisma.workspace.findUnique({
        where: { id: workspaceId },
      })

      if (!workspace) {
        return reply.code(404).send({ error: 'Workspace not found' })
      }

      const connectors = await connectorService.getConnectors(workspaceId)
      reply.send(connectors)
    }
  )

  app.get<{ Params: { workspaceId: string; connectorId: string } }>(
    '/workspaces/:workspaceId/connectors/:connectorId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, connectorId } = req.params as {
        workspaceId: string
        connectorId: string
      }

      const connector = await connectorService.getConnector(
        connectorId,
        workspaceId
      )

      if (!connector) {
        return reply.code(404).send({ error: 'Connector not found' })
      }

      reply.send(connector)
    }
  )

  app.post<{ Params: { workspaceId: string }; Body: unknown }>(
    '/workspaces/:workspaceId/connectors',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId } = req.params as { workspaceId: string }
      const body = req.body

      const validated = connectorSchema.parse(body)
      const connector = await connectorService.createConnector(
        workspaceId,
        validated
      )

      reply.code(201).send(connector)
    }
  )

  app.patch<{
    Params: { workspaceId: string; connectorId: string }
    Body: unknown
  }>(
    '/workspaces/:workspaceId/connectors/:connectorId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, connectorId } = req.params as {
        workspaceId: string
        connectorId: string
      }
      const body = req.body

      const validated = connectorSchema.partial().parse(body)
      const connector = await connectorService.updateConnector(
        connectorId,
        workspaceId,
        validated
      )

      reply.send(connector)
    }
  )

  app.delete<{ Params: { workspaceId: string; connectorId: string } }>(
    '/workspaces/:workspaceId/connectors/:connectorId',
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { workspaceId, connectorId } = req.params as {
        workspaceId: string
        connectorId: string
      }

      await connectorService.deleteConnector(connectorId, workspaceId)
      reply.code(204).send()
    }
  )
}
