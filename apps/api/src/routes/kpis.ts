import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getPrismaClient } from '../lib/prisma';

const createKPISchema = z.object({
  userId: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),
  unit: z.string().optional(),
});

const updateKPISchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  unit: z.string().optional(),
});

type CreateKPIRequest = z.infer<typeof createKPISchema>;
type UpdateKPIRequest = z.infer<typeof updateKPISchema>;

export async function kpisRoutes(app: FastifyInstance) {
  const prisma = getPrismaClient();

  app.post<{ Body: CreateKPIRequest }>('/kpis', async (request, reply) => {
    const validatedData = createKPISchema.parse(request.body);

    try {
      const kpi = await prisma.kpi.create({
        data: validatedData,
      });

      return reply.status(201).send(kpi);
    } catch (error) {
      throw error;
    }
  });

  app.get<{ Params: { id: string } }>('/kpis/:id', async (request, reply) => {
    const { id } = request.params;
    const kpi = await prisma.kpi.findUnique({
      where: { id },
      include: {
        metrics: {
          orderBy: { timestamp: 'desc' },
          take: 100,
        },
      },
    });

    if (!kpi) {
      return reply.status(404).send({ message: 'KPI not found' });
    }

    return kpi;
  });

  app.get<{ Querystring: { userId?: string } }>(
    '/kpis',
    async (request, reply) => {
      const { userId } = request.query;

      const kpis = await prisma.kpi.findMany({
        ...(userId && { where: { userId } }),
        include: {
          metrics: {
            orderBy: { timestamp: 'desc' },
            take: 10,
          },
        },
      });

      return kpis;
    }
  );

  app.put<{ Params: { id: string }; Body: UpdateKPIRequest }>(
    '/kpis/:id',
    async (request, reply) => {
      const { id } = request.params;
      const validatedData = updateKPISchema.parse(request.body);

      try {
        const kpi = await prisma.kpi.update({
          where: { id },
          data: validatedData,
        });

        return kpi;
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('not found')
        ) {
          return reply.status(404).send({ message: 'KPI not found' });
        }

        throw error;
      }
    }
  );

  app.delete<{ Params: { id: string } }>(
    '/kpis/:id',
    async (request, reply) => {
      const { id } = request.params;

      try {
        await prisma.kpi.delete({ where: { id } });
        return reply.status(204).send();
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('not found')
        ) {
          return reply.status(404).send({ message: 'KPI not found' });
        }

        throw error;
      }
    }
  );

  // Add metric to KPI
  app.post<{
    Params: { id: string };
    Body: { value: number; timestamp?: string };
  }>('/kpis/:id/metrics', async (request, reply) => {
    const { id } = request.params;
    const { value, timestamp } = request.body;

    try {
      const metric = await prisma.metric.create({
        data: {
          kpiId: id,
          value,
          timestamp: timestamp ? new Date(timestamp) : new Date(),
        },
      });

      return reply.status(201).send(metric);
    } catch (error) {
      throw error;
    }
  });

  // Get recent metrics for a KPI
  app.get<{
    Params: { id: string };
    Querystring: { limit?: string };
  }>('/kpis/:id/metrics', async (request, reply) => {
    const { id } = request.params;
    const { limit = '100' } = request.query;

    const metrics = await prisma.metric.findMany({
      where: { kpiId: id },
      orderBy: { timestamp: 'desc' },
      take: parseInt(limit, 10),
    });

    return metrics;
  });
}
