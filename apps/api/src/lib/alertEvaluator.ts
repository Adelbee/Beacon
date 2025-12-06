import { getPrismaClient } from './prisma';
import { createRedisClient } from './redis';
import { AlertCondition, EventStatus } from '@prisma/client';

interface AlertEvaluationContext {
  alertId: string;
  userId: string;
  metricTarget: string;
  condition: AlertCondition;
  threshold: number;
  percentage?: number;
  window: number;
  anomalyDetection: boolean;
}

interface MetricValue {
  value: number;
  timestamp: Date;
}

export class AlertEvaluator {
  private prisma = getPrismaClient();
  private redis: any;

  async initialize() {
    this.redis = await createRedisClient();
  }

  async evaluateAllAlerts() {
    const alerts = await this.prisma.alertRule.findMany({
      where: { enabled: true },
      include: { channels: true, user: true },
    });

    for (const alert of alerts) {
      try {
        await this.evaluateAlert(alert as any);
      } catch (error) {
        console.error(`Error evaluating alert ${alert.id}:`, error);
      }
    }
  }

  private async evaluateAlert(alert: any) {
    const context: AlertEvaluationContext = {
      alertId: alert.id,
      userId: alert.userId,
      metricTarget: alert.metricTarget,
      condition: alert.condition,
      threshold: alert.threshold,
      percentage: alert.percentage,
      window: alert.window,
      anomalyDetection: alert.anomalyDetection,
    };

    const recentMetrics = await this.getRecentMetrics(
      alert.metricTarget,
      alert.window
    );

    if (recentMetrics.length === 0) {
      return; // No metrics to evaluate
    }

    const latestMetric = recentMetrics[0];
    const shouldTrigger = this.shouldTriggerAlert(
      context,
      latestMetric,
      recentMetrics
    );

    if (shouldTrigger) {
      await this.triggerAlert(alert, latestMetric.value, recentMetrics);
    }
  }

  private async getRecentMetrics(
    metricTarget: string,
    windowSeconds: number
  ): Promise<MetricValue[]> {
    const cutoffTime = new Date(Date.now() - windowSeconds * 1000);

    const metrics = await this.prisma.metric.findMany({
      where: {
        kpi: {
          name: metricTarget,
        },
        timestamp: {
          gte: cutoffTime,
        },
      },
      orderBy: { timestamp: 'desc' },
      include: {
        kpi: true,
      },
    });

    return metrics.map((m) => ({
      value: m.value,
      timestamp: m.timestamp,
    }));
  }

  private shouldTriggerAlert(
    context: AlertEvaluationContext,
    latestMetric: MetricValue,
    allMetrics: MetricValue[]
  ): boolean {
    const { condition, threshold, percentage } = context;

    if (condition === 'ABOVE') {
      return latestMetric.value > threshold;
    } else if (condition === 'BELOW') {
      return latestMetric.value < threshold;
    } else if (condition === 'PERCENT_CHANGE' && percentage) {
      if (allMetrics.length < 2) {
        return false;
      }

      const oldestMetric = allMetrics[allMetrics.length - 1];
      const percentChange =
        ((latestMetric.value - oldestMetric.value) / oldestMetric.value) * 100;

      return Math.abs(percentChange) > percentage;
    }

    return false;
  }

  private async triggerAlert(
    alert: any,
    metricValue: number,
    recentMetrics: MetricValue[]
  ) {
    // Create alert event
    const event = await this.prisma.alertEvent.create({
      data: {
        userId: alert.userId,
        alertId: alert.id,
        status: 'TRIGGERED',
        metricValue,
        threshold: alert.threshold,
        message: `Alert triggered: ${alert.name}`,
      },
    });

    // Queue notifications for each channel
    for (const channel of alert.channels) {
      const channelConfig = JSON.parse(channel.config);
      await this.queueNotification(
        alert,
        event,
        channel.type,
        channelConfig,
        metricValue
      );
    }

    // Update event status if any notifications were sent
    await this.prisma.alertEvent.update({
      where: { id: event.id },
      data: { status: 'SENT' },
    });
  }

  private async queueNotification(
    alert: any,
    event: any,
    channelType: string,
    channelConfig: any,
    metricValue: number
  ) {
    const notificationPayload = {
      alertId: alert.id,
      eventId: event.id,
      userId: alert.userId,
      alertName: alert.name,
      channelType,
      channelConfig,
      metricValue,
      threshold: alert.threshold,
      timestamp: new Date().toISOString(),
    };

    const queueKey = `alert:notifications:${channelType}`;
    await this.redis.lPush(
      queueKey,
      JSON.stringify(notificationPayload)
    );

    // Set retry count
    const retryKey = `alert:event:${event.id}:retries`;
    await this.redis.set(retryKey, 0, { EX: 86400 }); // Expire after 24 hours
  }

  async processNotificationQueue(channelType: string, processor: (payload: any) => Promise<void>): Promise<void> {
    const queueKey = `alert:notifications:${channelType}`;
    const maxRetries = 3;
    const retryDelayMs = 5000;

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const item = await this.redis.rPop(queueKey);

      if (!item) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        continue;
      }

      const payload = JSON.parse(item);
      const retryKey = `alert:event:${payload.eventId}:retries`;
      let retries = await this.redis.get(retryKey);
      retries = parseInt(retries || '0', 10);

      try {
        await processor(payload);

        // Mark as successfully sent
        await this.prisma.alertEvent.update({
          where: { id: payload.eventId },
          data: { status: 'SENT' },
        });

        await this.redis.del(retryKey);
      } catch (error) {
        console.error(
          `Failed to send notification for event ${payload.eventId}:`,
          error
        );

        if (retries < maxRetries) {
          // Re-queue with retry count
          await this.redis.lPush(queueKey, item);
          await this.redis.set(retryKey, retries + 1, { EX: 86400 });

          // Exponential backoff
          const delay = retryDelayMs * Math.pow(2, retries);
          await new Promise((resolve) => setTimeout(resolve, delay));
        } else {
          // Mark as failed after max retries
          await this.prisma.alertEvent.update({
            where: { id: payload.eventId },
            data: {
              status: 'FAILED',
              error: error instanceof Error ? error.message : 'Unknown error',
            },
          });

          await this.redis.del(retryKey);
        }
      }
    }
  }
}

export async function createAlertEvaluator(): Promise<AlertEvaluator> {
  const evaluator = new AlertEvaluator();
  await evaluator.initialize();
  return evaluator;
}
