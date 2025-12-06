import { Test } from '@nestjs/testing';
import { StripeConnector } from '../src/connectors/stripe/stripe.connector';

describe('StripeConnector', () => {
  let connector: StripeConnector;

  beforeEach(async () => {
    connector = new StripeConnector();
  });

  describe('validateConfig', () => {
    it('should validate valid stripe config', async () => {
      const config = {
        name: 'test',
        type: 'stripe',
        authConfig: {
          apiKey: 'sk_test_123',
        },
        schemaMapping: {},
      };

      const result = await connector.validateConfig(config);
      expect(result.valid).toBe(true);
    });

    it('should reject config without apiKey', async () => {
      const config = {
        name: 'test',
        type: 'stripe',
        authConfig: {},
        schemaMapping: {},
      };

      const result = await connector.validateConfig(config);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('apiKey is required in authConfig');
    });

    it('should reject config without name', async () => {
      const config = {
        name: '',
        type: 'stripe',
        authConfig: {
          apiKey: 'sk_test_123',
        },
        schemaMapping: {},
      };

      const result = await connector.validateConfig(config);
      expect(result.valid).toBe(false);
    });
  });

  describe('getSupportedMetrics', () => {
    it('should return stripe metrics', () => {
      const metrics = connector.getSupportedMetrics();
      expect(metrics).toContain('revenue');
      expect(metrics).toContain('transactions');
      expect(metrics).toContain('refunds');
    });
  });

  describe('init', () => {
    it('should throw error for invalid config', async () => {
      const config = {
        name: 'test',
        type: 'stripe',
        authConfig: {},
        schemaMapping: {},
      };

      await expect(connector.init(config)).rejects.toThrow('Invalid connector config');
    });

    it('should initialize successfully with valid config', async () => {
      const config = {
        name: 'test',
        type: 'stripe',
        authConfig: {
          apiKey: 'sk_test_123',
        },
        schemaMapping: {},
      };

      await expect(connector.init(config)).resolves.not.toThrow();
    });
  });
});
