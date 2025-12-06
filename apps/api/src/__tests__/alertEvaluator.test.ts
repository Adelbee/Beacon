import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AlertEvaluator } from '../lib/alertEvaluator';
import { AlertCondition } from '@prisma/client';

describe('Alert Evaluator', () => {
  let evaluator: AlertEvaluator;

  beforeEach(async () => {
    // Mock the evaluator for testing
    evaluator = new AlertEvaluator();
  });

  describe('shouldTriggerAlert', () => {
    it('should trigger alert when value is above threshold', () => {
      const context = {
        alertId: 'alert-1',
        userId: 'user-1',
        metricTarget: 'cpu-usage',
        condition: 'ABOVE' as AlertCondition,
        threshold: 80,
        window: 300,
        anomalyDetection: false,
      };

      const latestMetric = { value: 85, timestamp: new Date() };
      const allMetrics = [latestMetric];

      // Test by accessing private method through any
      const shouldTrigger = (evaluator as any).shouldTriggerAlert(
        context,
        latestMetric,
        allMetrics
      );

      expect(shouldTrigger).toBe(true);
    });

    it('should not trigger alert when value is below threshold', () => {
      const context = {
        alertId: 'alert-1',
        userId: 'user-1',
        metricTarget: 'cpu-usage',
        condition: 'ABOVE' as AlertCondition,
        threshold: 80,
        window: 300,
        anomalyDetection: false,
      };

      const latestMetric = { value: 75, timestamp: new Date() };
      const allMetrics = [latestMetric];

      const shouldTrigger = (evaluator as any).shouldTriggerAlert(
        context,
        latestMetric,
        allMetrics
      );

      expect(shouldTrigger).toBe(false);
    });

    it('should trigger alert when value is below threshold for BELOW condition', () => {
      const context = {
        alertId: 'alert-1',
        userId: 'user-1',
        metricTarget: 'uptime',
        condition: 'BELOW' as AlertCondition,
        threshold: 99,
        window: 300,
        anomalyDetection: false,
      };

      const latestMetric = { value: 98, timestamp: new Date() };
      const allMetrics = [latestMetric];

      const shouldTrigger = (evaluator as any).shouldTriggerAlert(
        context,
        latestMetric,
        allMetrics
      );

      expect(shouldTrigger).toBe(true);
    });

    it('should handle PERCENT_CHANGE condition correctly', () => {
      const context = {
        alertId: 'alert-1',
        userId: 'user-1',
        metricTarget: 'sales',
        condition: 'PERCENT_CHANGE' as AlertCondition,
        threshold: 80,
        percentage: 25,
        window: 300,
        anomalyDetection: false,
      };

      const latestMetric = { value: 150, timestamp: new Date() };
      const oldestMetric = { value: 100, timestamp: new Date(Date.now() - 300000) };
      const allMetrics = [latestMetric, oldestMetric];

      const shouldTrigger = (evaluator as any).shouldTriggerAlert(
        context,
        latestMetric,
        allMetrics
      );

      // 50% change is > 25% threshold
      expect(shouldTrigger).toBe(true);
    });

    it('should not trigger for PERCENT_CHANGE with insufficient data', () => {
      const context = {
        alertId: 'alert-1',
        userId: 'user-1',
        metricTarget: 'sales',
        condition: 'PERCENT_CHANGE' as AlertCondition,
        threshold: 80,
        percentage: 25,
        window: 300,
        anomalyDetection: false,
      };

      const latestMetric = { value: 150, timestamp: new Date() };
      const allMetrics = [latestMetric]; // Only one metric

      const shouldTrigger = (evaluator as any).shouldTriggerAlert(
        context,
        latestMetric,
        allMetrics
      );

      expect(shouldTrigger).toBe(false);
    });
  });
});
