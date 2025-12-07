import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';
import { BaseConnector } from '../base/base-connector';
import { isStripeAuthConfig } from '../base/auth-config.guards';
import { ConnectorConfig, NormalizedMetric } from '../base/connector.interface';

@Injectable()
export class StripeConnector extends BaseConnector {
  private stripe!: Stripe;

  async init(config: ConnectorConfig): Promise<void> {
    await super.init(config);

    if (!isStripeAuthConfig(this.config.authConfig)) {
      throw new Error('Stripe API key is required in authConfig');
    }

    const { apiKey } = this.config.authConfig;

    this.stripe = new Stripe(apiKey, {
      apiVersion: '2023-08-16',
    });
  }

  async authenticate(): Promise<void> {
    try {
      await this.stripe.accounts.retrieve();
      this.logger.debug('Stripe authentication successful');
    } catch (error) {
      this.logger.error(`Stripe authentication failed: ${error}`);
      throw error;
    }
  }

  getSupportedMetrics(): string[] {
    return ['revenue', 'transactions', 'failed_transactions', 'refunds', 'mrr', 'arr'];
  }

  async fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]> {
    return this.retryWithExponentialBackoff(async () => {
      const metrics: NormalizedMetric[] = [];

      // Fetch charges (transactions and revenue)
      const charges = await this.stripe.charges.list({
        created: {
          gte: Math.floor(startDate.getTime() / 1000),
          lt: Math.floor(endDate.getTime() / 1000),
        },
        limit: 100,
      });

      // Process charges
      for await (const charge of (charges as any).autoPagingEach({ limit: 100 })) {
        // Revenue metric
        metrics.push({
          metricType: 'revenue',
          timestamp: new Date(charge.created * 1000),
          value: charge.amount / 100, // Convert cents to dollars
          dimensions: {
            currency: charge.currency,
            status: charge.status,
            payment_method: charge.payment_method_details?.type,
          },
          sourceId: charge.id,
          metadata: {
            description: charge.description,
            customer_id: charge.customer,
          },
        });

        // Transaction metric
        metrics.push({
          metricType: 'transactions',
          timestamp: new Date(charge.created * 1000),
          value: 1,
          dimensions: {
            status: charge.status,
          },
          sourceId: charge.id,
        });

        // Failed transactions
        if (charge.status === 'failed') {
          metrics.push({
            metricType: 'failed_transactions',
            timestamp: new Date(charge.created * 1000),
            value: 1,
            sourceId: charge.id,
          });
        }
      }

      // Fetch refunds
      const refunds = await this.stripe.refunds.list({
        created: {
          gte: Math.floor(startDate.getTime() / 1000),
          lt: Math.floor(endDate.getTime() / 1000),
        },
        limit: 100,
      });

      for await (const refund of (refunds as any).autoPagingEach({ limit: 100 })) {
        metrics.push({
          metricType: 'refunds',
          timestamp: new Date(refund.created * 1000),
          value: refund.amount / 100,
          dimensions: {
            currency: refund.currency,
            reason: refund.reason,
          },
          sourceId: refund.id,
        });
      }

      return metrics;
    });
  }

  async validateConfig(config: ConnectorConfig): Promise<{ valid: boolean; errors?: string[] }> {
    const validation = await super.validateConfig(config);
    const errors = validation.errors ?? [];

    if (!config.authConfig.apiKey) {
      errors.push('apiKey is required in authConfig');
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
}
