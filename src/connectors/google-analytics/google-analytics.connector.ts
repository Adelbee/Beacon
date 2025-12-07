import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { BaseConnector } from '../base/base-connector';
import {
  isOAuthRefreshTokenAuthConfig,
  OAuthRefreshTokenAuthConfig,
} from '../base/auth-config.guards';
import { ConnectorConfig, NormalizedMetric } from '../base/connector.interface';

interface GoogleAuthResponse {
  access_token: string;
}

const isGoogleAuthResponse = (data: unknown): data is GoogleAuthResponse =>
  typeof (data as { access_token?: unknown })?.access_token === 'string';

@Injectable()
export class GoogleAnalyticsConnector extends BaseConnector {
  private accessToken!: string;

  async init(config: ConnectorConfig): Promise<void> {
    await super.init(config);
    this.getGoogleAuthConfig();
  }

  async authenticate(): Promise<void> {
    try {
      const { refreshToken, clientId, clientSecret } = this.getGoogleAuthConfig();
      const response = await axios.post('https://oauth2.googleapis.com/token', {
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      });

      if (!isGoogleAuthResponse(response.data)) {
        throw new Error('Invalid authentication response from Google Analytics');
      }

      this.accessToken = response.data.access_token;
      this.logger.debug('Google Analytics authentication successful');
    } catch (error) {
      this.logger.error(`Google Analytics authentication failed: ${error}`);
      throw error;
    }
  }

  private getGoogleAuthConfig(): OAuthRefreshTokenAuthConfig {
    const authConfig = this.config.authConfig;

    if (!isOAuthRefreshTokenAuthConfig(authConfig)) {
      throw new Error('refreshToken, clientId, and clientSecret are required in authConfig');
    }

    return authConfig;
  }

  getSupportedMetrics(): string[] {
    return ['pageviews', 'sessions', 'bounce_rate', 'avg_session_duration', 'conversions', 'revenue'];
  }

  async fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]> {
    return this.retryWithExponentialBackoff(async () => {
      await this.authenticate();

      const metrics: NormalizedMetric[] = [];
      const { propertyId } = this.config.schemaMapping;

      if (!propertyId) {
        throw new Error('propertyId is required in schemaMapping');
      }

      // Fetch pageviews and sessions
      const response = await axios.post(
        'https://analyticsreporting.googleapis.com/v4/reports:batchGet',
        {
          reportRequests: [
            {
              viewId: propertyId,
              dateRanges: [
                {
                  startDate: this.formatDateForGA(startDate),
                  endDate: this.formatDateForGA(endDate),
                },
              ],
              metrics: [
                { expression: 'ga:pageviews' },
                { expression: 'ga:sessions' },
                { expression: 'ga:bounceRate' },
                { expression: 'ga:avgSessionDuration' },
                { expression: 'ga:goalConversionRateAll' },
              ],
              dimensions: [{ name: 'ga:date' }],
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const reports = response.data.reports?.[0];
      if (!reports?.data?.rows) {
        return metrics;
      }

      for (const row of reports.data.rows) {
        const date = this.parseGADate(row.dimensions[0]);
        const values = row.metrics[0].values;

        metrics.push({
          metricType: 'pageviews',
          timestamp: date,
          value: parseInt(values[0], 10),
          sourceId: `ga_${date.toISOString()}`,
        });

        metrics.push({
          metricType: 'sessions',
          timestamp: date,
          value: parseInt(values[1], 10),
          sourceId: `ga_${date.toISOString()}`,
        });

        metrics.push({
          metricType: 'bounce_rate',
          timestamp: date,
          value: parseFloat(values[2]),
          sourceId: `ga_${date.toISOString()}`,
        });

        metrics.push({
          metricType: 'avg_session_duration',
          timestamp: date,
          value: parseFloat(values[3]),
          sourceId: `ga_${date.toISOString()}`,
        });

        metrics.push({
          metricType: 'conversions',
          timestamp: date,
          value: parseFloat(values[4]),
          sourceId: `ga_${date.toISOString()}`,
        });
      }

      return metrics;
    });
  }

  async validateConfig(config: ConnectorConfig): Promise<{ valid: boolean; errors?: string[] }> {
    const validation = await super.validateConfig(config);
    const errors = validation.errors ?? [];

    const { refreshToken, clientId, clientSecret } = config.authConfig;
    if (!refreshToken) errors.push('refreshToken is required in authConfig');
    if (!clientId) errors.push('clientId is required in authConfig');
    if (!clientSecret) errors.push('clientSecret is required in authConfig');

    if (!config.schemaMapping?.propertyId) {
      errors.push('propertyId is required in schemaMapping');
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  private formatDateForGA(date: Date): string {
    return date.toISOString().split('T')[0].replace(/-/g, '');
  }

  private parseGADate(dateStr: string): Date {
    const year = parseInt(dateStr.substring(0, 4), 10);
    const month = parseInt(dateStr.substring(4, 6), 10) - 1;
    const day = parseInt(dateStr.substring(6, 8), 10);
    return new Date(year, month, day);
  }
}
