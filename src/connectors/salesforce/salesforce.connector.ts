import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { BaseConnector } from '../base/base-connector';
import {
  isOAuthRefreshTokenAuthConfig,
  SalesforceAuthConfig,
} from '../base/auth-config.guards';
import { ConnectorConfig, NormalizedMetric } from '../base/connector.interface';

interface SalesforceAuthResponse {
  access_token: string;
  instance_url?: string;
}

const isSalesforceAuthResponse = (data: unknown): data is SalesforceAuthResponse =>
  typeof (data as { access_token?: unknown })?.access_token === 'string';

@Injectable()
export class SalesforceConnector extends BaseConnector {
  private accessToken!: string;
  private instanceUrl!: string;

  async init(config: ConnectorConfig): Promise<void> {
    await super.init(config);
    const authConfig = this.getSalesforceAuthConfig();
    this.instanceUrl = authConfig.instanceUrl ?? 'https://login.salesforce.com';
  }

  async authenticate(): Promise<void> {
    try {
      const { clientId, clientSecret, refreshToken } = this.getSalesforceAuthConfig();
      const response = await axios.post(
        `${this.instanceUrl}/services/oauth2/token`,
        {
          grant_type: 'refresh_token',
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: refreshToken,
        },
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        },
      );

      if (!isSalesforceAuthResponse(response.data)) {
        throw new Error('Invalid authentication response from Salesforce');
      }

      this.accessToken = response.data.access_token;
      this.instanceUrl = response.data.instance_url || this.instanceUrl;
      this.logger.debug('Salesforce authentication successful');
    } catch (error) {
      this.logger.error(`Salesforce authentication failed: ${error}`);
      throw error;
    }
  }

  private getSalesforceAuthConfig(): SalesforceAuthConfig {
    const authConfig = this.config.authConfig;

    if (!isOAuthRefreshTokenAuthConfig(authConfig)) {
      throw new Error('clientId, clientSecret, and refreshToken are required in authConfig');
    }

    return authConfig as SalesforceAuthConfig;
  }

  getSupportedMetrics(): string[] {
    return ['pipeline_value', 'deals_won', 'deals_lost', 'conversion_rate'];
  }

  async fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]> {
    return this.retryWithExponentialBackoff(async () => {
      await this.authenticate();

      const metrics: NormalizedMetric[] = [];
      const soqlQuery = this.buildSOQLQuery(startDate, endDate);

      try {
        const response = await axios.get(
          `${this.instanceUrl}/services/data/v57.0/query`,
          {
            params: { q: soqlQuery },
            headers: {
              Authorization: `Bearer ${this.accessToken}`,
              'Content-Type': 'application/json',
            },
          },
        );

        for (const record of response.data.records || []) {
          const stageMetrics = this.extractStageMetrics(record, startDate);
          metrics.push(...stageMetrics);
        }
      } catch (error) {
        this.logger.error(`Failed to fetch Salesforce data: ${error}`);
        throw error;
      }

      return metrics;
    });
  }

  async validateConfig(config: ConnectorConfig): Promise<{ valid: boolean; errors?: string[] }> {
    const validation = await super.validateConfig(config);
    const errors = validation.errors ?? [];

    const { clientId, clientSecret, refreshToken } = config.authConfig;
    if (!clientId) errors.push('clientId is required in authConfig');
    if (!clientSecret) errors.push('clientSecret is required in authConfig');
    if (!refreshToken) errors.push('refreshToken is required in authConfig');

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  private buildSOQLQuery(startDate: Date, endDate: Date): string {
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];

    return `SELECT Id, Amount, StageName, CreatedDate FROM Opportunity 
            WHERE CreatedDate >= ${startDateStr}T00:00:00Z 
            AND CreatedDate < ${endDateStr}T23:59:59Z`;
  }

  private extractStageMetrics(record: any, date: Date): NormalizedMetric[] {
    const metrics: NormalizedMetric[] = [];
    const amount = parseFloat(record.Amount) || 0;

    // Pipeline value
    metrics.push({
      metricType: 'pipeline_value',
      timestamp: date,
      value: amount,
      dimensions: {
        stage: record.StageName,
      },
      sourceId: record.Id,
    });

    // Deals won
    if (record.StageName === 'Closed Won') {
      metrics.push({
        metricType: 'deals_won',
        timestamp: date,
        value: 1,
        dimensions: {
          amount: amount,
        },
        sourceId: record.Id,
      });
    }

    // Deals lost
    if (record.StageName === 'Closed Lost') {
      metrics.push({
        metricType: 'deals_lost',
        timestamp: date,
        value: 1,
        sourceId: record.Id,
      });
    }

    return metrics;
  }
}
