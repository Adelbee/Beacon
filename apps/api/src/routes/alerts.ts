import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getPrismaClient } from '../lib/prisma';
import { AlertCondition, ChannelType } from '@prisma/client';

const createAlertRuleSchema = z.object({
  userId: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),
  metricTarget: z.string().min(1),
  condition: z.enum(['ABOVE', 'BELOW', 'PERCENT_CHANGE']),
  threshold: z.number(),
  percentage: z.number().optional(),
  window: z.number().default(300),
  channels: z.array(
    z.object({
      type: z.enum(['EMAIL', 'SLACK', 'WEBHOOK']),
      config: z.record(z.any()),
    })
  ),
  anomalyDetection: z.boolean().default(false),
});

const updateAlertRuleSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  condition: z.enum(['ABOVE', 'BELOW', 'PERCENT_CHANGE']).optional(),
  threshold: z.number().optional(),
  percentage: z.number().optional(),
  window: z.number().optional(),
  enabled: z.boolean().optional(),
  anomalyDetection: z.boolean().optional(),
  channels: z.array(
    z.object({
      type: z.enum(['EMAIL', 'SLACK', 'WEBHOOK']),
      config: z.record(z.any()),
    })
  ).optional(),
});

type CreateAlertRuleRequest = z.infer<typeof createAlertRuleSchema>;
type UpdateAlertRuleRequest = z.infer<typeof updateAlertRuleSchema>;

export async function alertsRoutes(app: FastifyInstance) {
  const prisma = getPrismaClient();

  // Create alert rule
  app.post<{ Body: CreateAlertRuleRequest }>('/alerts', async (request, reply) => {
    const validatedData = createAlertRuleSchema.parse(request.body);
    const { channels, ...alertData } = validatedData;

    try {
      const alert = await prisma.alertRule.create({
        data: {
          ...alertData,
          condition: alertData.condition as AlertCondition,
          channels: {
            create: channels.map((channel) => ({
              type: channel.type as ChannelType,
              config: JSON.stringify(channel.config),
            })),
          },
        },
        include: { channels: true },
      });

      return reply.status(201).send(alert);
    } catch (error) {
      throw error;
    }
  });

  // Get alert rule by ID
  app.get<{ Params: { id: string } }>(
    '/alerts/:id',
    async (request, reply) => {
      const { id } = request.params;
      const alert = await prisma.alertRule.findUnique({
        where: { id },
        include: { channels: true },
      });

      if (!alert) {
        return reply.status(404).send({ message: 'Alert not found' });
      }

      return {
        ...alert,
        channels: alert.channels.map((c) => ({
          ...c,
          config: JSON.parse(c.config),
        })),
      };
    }
  );

  // List alerts by user
  app.get<{ Querystring: { userId?: string; enabled?: string } }>(
    '/alerts',
    async (request, reply) => {
      const { userId, enabled } = request.query;

      const alerts = await prisma.alertRule.findMany({
        where: {
          ...(userId && { userId }),
          ...(enabled !== undefined && { enabled: enabled === 'true' }),
        },
        include: { channels: true },
      });

      return alerts.map((alert) => ({
        ...alert,
        channels: alert.channels.map((c) => ({
          ...c,
          config: JSON.parse(c.config),
        })),
      }));
    }
  );

  // Update alert rule
  app.put<{ Params: { id: string }; Body: UpdateAlertRuleRequest }>(
    '/alerts/:id',
    async (request, reply) => {
      const { id } = request.params;
      const validatedData = updateAlertRuleSchema.parse(request.body);
      const { channels, ...alertData } = validatedData;

      try {
        // Delete old channels if new ones provided
        if (channels) {
          await prisma.alertChannel.deleteMany({ where: { alertId: id } });
        }

        const alert = await prisma.alertRule.update({
          where: { id },
          data: {
            ...alertData,
            ...(alertData.condition && {
              condition: alertData.condition as AlertCondition,
            }),
            ...(channels && {
              channels: {
                create: channels.map((channel) => ({
                  type: channel.type as ChannelType,
                  config: JSON.stringify(channel.config),
                })),
              },
            }),
          },
          include: { channels: true },
        });

        return {
          ...alert,
          channels: alert.channels.map((c) => ({
            ...c,
            config: JSON.parse(c.config),
          })),
        };
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('not found')
        ) {
          return reply.status(404).send({ message: 'Alert not found' });
        }

        throw error;
      }
    }
  );

  // Delete alert rule
  app.delete<{ Params: { id: string } }>(
    '/alerts/:id',
    async (request, reply) => {
      const { id } = request.params;

      try {
        await prisma.alertRule.delete({ where: { id } });
        return reply.status(204).send();
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('not found')
        ) {
          return reply.status(404).send({ message: 'Alert not found' });
        }

        throw error;
      }
    }
  );

  // Get events for specific alert
  app.get<{
    Params: { id: string };
    Querystring: { limit?: string };
  }>('/alerts/:id/events', async (request, reply) => {
    const { id } = request.params;
    const { limit = '100' } = request.query;

    const events = await prisma.alertEvent.findMany({
      where: { alertId: id },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit, 10),
    });

    return events;
  });

  // Get all alert events (audit log) - must be after parameterized routes
  app.get<{
    Querystring: { userId?: string; alertId?: string; limit?: string };
  }>('/events', async (request, reply) => {
    const { userId, alertId, limit = '100' } = request.query;

    const events = await prisma.alertEvent.findMany({
      where: {
        ...(userId && { userId }),
        ...(alertId && { alertId }),
      },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit, 10),
    });

    return events;
  });

  // Mark event as acknowledged
  app.patch<{ Params: { id: string } }>(
    '/events/:id/acknowledge',
    async (request, reply) => {
      const { id } = request.params;

      try {
        const event = await prisma.alertEvent.update({
          where: { id },
          data: { status: 'ACKNOWLEDGED' },
        });

        return event;
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('not found')
        ) {
          return reply.status(404).send({ message: 'Event not found' });
        }

        throw error;
      }
    }
  );
}
