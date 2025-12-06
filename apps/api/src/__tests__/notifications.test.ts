import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sendEmail, sendSlackNotification, sendWebhookNotification, sendNotification } from '../lib/notifications';

describe('Notifications', () => {
  const mockPayload = {
    alertId: 'alert-1',
    eventId: 'event-1',
    userId: 'user-1',
    alertName: 'High CPU Usage',
    channelType: 'SLACK',
    channelConfig: {},
    metricValue: 85,
    threshold: 80,
    timestamp: new Date().toISOString(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  describe('sendEmail', () => {
    it('should format email correctly', async () => {
      const consoleSpy = vi.spyOn(console, 'log');
      const config = { recipient: 'test@example.com' };

      await sendEmail(config, mockPayload);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[EMAIL] Sending to test@example.com')
      );

      consoleSpy.mockRestore();
    });
  });

  describe('sendSlackNotification', () => {
    it('should send Slack webhook successfully', async () => {
      const config = { webhookUrl: 'https://hooks.slack.com/services/...' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
      });

      await sendSlackNotification(config, mockPayload);

      expect(global.fetch).toHaveBeenCalledWith(
        config.webhookUrl,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should throw error on Slack webhook failure', async () => {
      const config = { webhookUrl: 'https://hooks.slack.com/services/...' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: 'Forbidden',
      });

      await expect(sendSlackNotification(config, mockPayload)).rejects.toThrow(
        'Slack webhook failed: 403 Forbidden'
      );
    });
  });

  describe('sendWebhookNotification', () => {
    it('should send webhook successfully', async () => {
      const config = { url: 'https://example.com/webhook' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
      });

      await sendWebhookNotification(config, mockPayload);

      expect(global.fetch).toHaveBeenCalledWith(
        config.url,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      );
    });

    it('should include custom headers in webhook request', async () => {
      const config = {
        url: 'https://example.com/webhook',
        headers: { Authorization: 'Bearer token123' },
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
      });

      await sendWebhookNotification(config, mockPayload);

      expect(global.fetch).toHaveBeenCalledWith(
        config.url,
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer token123',
          }),
        })
      );
    });

    it('should throw error on webhook failure', async () => {
      const config = { url: 'https://example.com/webhook' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      });

      await expect(sendWebhookNotification(config, mockPayload)).rejects.toThrow(
        'Webhook failed: 500 Internal Server Error'
      );
    });
  });

  describe('sendNotification', () => {
    it('should route to correct handler for EMAIL', async () => {
      const consoleSpy = vi.spyOn(console, 'log');
      const config = { recipient: 'test@example.com' };

      await sendNotification('EMAIL', config, mockPayload);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[EMAIL]')
      );

      consoleSpy.mockRestore();
    });

    it('should route to correct handler for SLACK', async () => {
      const config = { webhookUrl: 'https://hooks.slack.com/services/...' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
      });

      await sendNotification('SLACK', config, mockPayload);

      expect(global.fetch).toHaveBeenCalled();
    });

    it('should route to correct handler for WEBHOOK', async () => {
      const config = { url: 'https://example.com/webhook' };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        status: 200,
      });

      await sendNotification('WEBHOOK', config, mockPayload);

      expect(global.fetch).toHaveBeenCalled();
    });

    it('should throw error for unknown channel type', async () => {
      await expect(
        sendNotification('UNKNOWN' as any, {}, mockPayload)
      ).rejects.toThrow('Unknown channel type: UNKNOWN');
    });
  });
});
