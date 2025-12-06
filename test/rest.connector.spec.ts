import { Test } from '@nestjs/testing';
import { RestConnector } from '../src/connectors/rest/rest.connector';
import axios from 'axios';

jest.mock('axios');

describe('RestConnector', () => {
  let connector: RestConnector;

  beforeEach(async () => {
    connector = new RestConnector();
    jest.clearAllMocks();
  });

  describe('validateConfig', () => {
    it('should validate valid REST config', async () => {
      const config = {
        name: 'test',
        type: 'rest',
        authConfig: {
          type: 'bearer_token',
          token: 'test-token',
        },
        schemaMapping: {
          endpoint: 'https://api.example.com/metrics',
        },
      };

      const result = await connector.validateConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should reject config without endpoint', async () => {
      const config = {
        name: 'test',
        type: 'rest',
        authConfig: {
          type: 'bearer_token',
        },
        schemaMapping: {},
      };

      const result = await connector.validateConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('endpoint is required in schemaMapping');
    });
  });

  describe('fetchMetrics', () => {
    it('should fetch and normalize metrics', async () => {
      const config = {
        name: 'test',
        type: 'rest',
        authConfig: {
          type: 'bearer_token',
          token: 'test-token',
        },
        schemaMapping: {
          endpoint: 'https://api.example.com/metrics',
          fieldMappings: {
            metricType: 'type',
            value: 'amount',
            timestamp: 'date',
          },
        },
      };

      await connector.init(config);

      const mockData = [
        {
          type: 'pageviews',
          amount: 100,
          date: '2024-01-01T00:00:00Z',
          id: '1',
        },
        {
          type: 'revenue',
          amount: 500,
          date: '2024-01-02T00:00:00Z',
          id: '2',
        },
      ];

      (axios.get as jest.Mock).mockResolvedValue({ data: mockData });

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const metrics = await connector.fetchMetrics(startDate, endDate);

      expect(metrics.length).toBe(2);
      expect(metrics[0].metricType).toBe('pageviews');
      expect(metrics[0].value).toBe(100);
      expect(metrics[1].metricType).toBe('revenue');
    });

    it('should handle pagination', async () => {
      const config = {
        name: 'test',
        type: 'rest',
        authConfig: {
          type: 'api_key',
          apiKey: 'test-key',
        },
        schemaMapping: {
          endpoint: 'https://api.example.com/metrics',
          fieldMappings: {
            metricType: 'type',
            value: 'amount',
          },
        },
        syncConfig: {
          pageSize: 2,
        },
      };

      await connector.init(config);

      const page1 = [
        { type: 'metric1', amount: 100, id: '1' },
        { type: 'metric2', amount: 200, id: '2' },
      ];

      const page2 = [
        { type: 'metric3', amount: 300, id: '3' },
      ];

      (axios.get as jest.Mock)
        .mockResolvedValueOnce({ data: page1 })
        .mockResolvedValueOnce({ data: page2 });

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const metrics = await connector.fetchMetrics(startDate, endDate);

      expect(metrics.length).toBe(3);
      expect(axios.get).toHaveBeenCalledTimes(2);
    });
  });

  describe('getAuthHeaders', () => {
    it('should return bearer token header', async () => {
      const config = {
        name: 'test',
        type: 'rest',
        authConfig: {
          type: 'bearer_token',
          token: 'my-token',
        },
        schemaMapping: {
          endpoint: 'https://api.example.com/metrics',
        },
      };

      await connector.init(config);
      const headers = (connector as any).getAuthHeaders();

      expect(headers.Authorization).toBe('Bearer my-token');
    });

    it('should return API key header', async () => {
      const config = {
        name: 'test',
        type: 'rest',
        authConfig: {
          type: 'api_key',
          apiKey: 'my-api-key',
        },
        schemaMapping: {
          endpoint: 'https://api.example.com/metrics',
        },
      };

      await connector.init(config);
      const headers = (connector as any).getAuthHeaders();

      expect(headers['X-API-Key']).toBe('my-api-key');
    });
  });
});
