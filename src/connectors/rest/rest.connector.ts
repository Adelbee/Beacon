import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { BaseConnector } from '../base/base-connector';
import { ConnectorConfig, NormalizedMetric } from '../base/connector.interface';

@Injectable()
export class RestConnector extends BaseConnector {
  private logger = new Logger('RestConnector');

  getSupportedMetrics(): string[] {
    return ['custom_metric']; // Generic REST connector can fetch any metric
  }

  async fetchMetrics(startDate: Date, endDate: Date): Promise<NormalizedMetric[]> {
    return this.retryWithExponentialBackoff(async () => {
      const metrics: NormalizedMetric[] = [];
      const { endpoint, method = 'GET', bodyTemplate } = this.config.schemaMapping;

      if (!endpoint) {
        throw new Error('endpoint is required in schemaMapping');
      }

      const headers = this.getAuthHeaders();
      const pageSize = this.config.syncConfig?.pageSize || 100;
      let page = 0;
      let hasMore = true;

      while (hasMore) {
        try {
          const endpointStr = typeof endpoint === 'string' ? endpoint : '';
          const methodStr = typeof method === 'string' ? method : 'GET';
          const requestUrl = this.buildUrl(endpointStr, startDate, endDate, page, pageSize);
          const requestConfig: any = {
            headers,
            timeout: this.timeoutMs,
          };

          let response;
          if (methodStr.toUpperCase() === 'POST') {
            const body: Record<string, any> = bodyTemplate ? { ...bodyTemplate } : {};
            body.startDate = startDate;
            body.endDate = endDate;
            body.page = page;
            body.limit = pageSize;
            response = await axios.post(requestUrl, body, requestConfig);
          } else {
            response = await axios.get(requestUrl, requestConfig);
          }

          const data = response.data;
          const records = Array.isArray(data) ? data : data.data || data.records || [];

          if (!records.length) {
            hasMore = false;
            break;
          }

          for (const record of records) {
            const normalized = this.normalizeRecord(record, startDate);
            if (normalized) {
              metrics.push(normalized);
            }
          }

          // Check if there are more pages
          hasMore =
            records.length === pageSize &&
            (data.hasMore || data.nextPage !== undefined || data.nextCursor);
          page++;
        } catch (error) {
          this.logger.error(`Failed to fetch from REST endpoint: ${error}`);
          throw error;
        }
      }

      return metrics;
    });
  }

  async validateConfig(config: ConnectorConfig): Promise<{ valid: boolean; errors?: string[] }> {
    const validation = await super.validateConfig(config);
    const errors = validation.errors ?? [];

    if (!config.schemaMapping?.endpoint) {
      errors.push('endpoint is required in schemaMapping');
    }

    if (!config.authConfig.type) {
      errors.push('authConfig.type is required');
    }

    return {
      valid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  private buildUrl(
    endpoint: string,
    startDate: Date,
    endDate: Date,
    page: number,
    pageSize: number,
  ): string {
    const url = new URL(endpoint);
    url.searchParams.append('startDate', startDate.toISOString());
    url.searchParams.append('endDate', endDate.toISOString());
    url.searchParams.append('page', page.toString());
    url.searchParams.append('limit', pageSize.toString());
    return url.toString();
  }

  private normalizeRecord(record: any, timestamp: Date): NormalizedMetric | null {
    const schemaMapping = this.config.schemaMapping as Record<string, any>;
    const fieldMappings = schemaMapping.fieldMappings;

    if (!fieldMappings || typeof fieldMappings !== 'object') {
      this.logger.warn('fieldMappings not configured for REST connector');
      return null;
    }

    const metricType = record[fieldMappings.metricType] || 'custom_metric';
    const value = parseFloat(record[fieldMappings.value]) || 0;
    const recordTimestamp = record[fieldMappings.timestamp]
      ? new Date(record[fieldMappings.timestamp])
      : timestamp;

    const dimensions: Record<string, any> = {};
    const dimensionMappings = fieldMappings.dimensions;
    if (dimensionMappings && typeof dimensionMappings === 'object') {
      for (const [key, sourceField] of Object.entries(dimensionMappings)) {
        if (sourceField && record[sourceField as string]) {
          dimensions[key] = record[sourceField as string];
        }
      }
    }

    return {
      metricType,
      timestamp: recordTimestamp,
      value,
      dimensions: Object.keys(dimensions).length > 0 ? dimensions : undefined,
      sourceId: record.id || record.Id,
      metadata: record,
    };
  }
}
