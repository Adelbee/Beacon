'use client';

import { useState, useEffect } from 'react';
import { Button } from '@beacon/ui';

interface AlertFormData {
  name: string;
  description: string;
  metricTarget: string;
  condition: 'ABOVE' | 'BELOW' | 'PERCENT_CHANGE';
  threshold: number;
  percentage: number;
  window: number;
  anomalyDetection: boolean;
  channels: Array<{
    type: 'EMAIL' | 'SLACK' | 'WEBHOOK';
    config: Record<string, string>;
  }>;
}

interface AlertFormProps {
  alertId?: string;
  onSave?: () => void;
  isEditing?: boolean;
}

export function AlertForm({ alertId, onSave, isEditing = false }: AlertFormProps) {
  const [loading, setLoading] = useState(!!alertId);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<AlertFormData>({
    name: '',
    description: '',
    metricTarget: '',
    condition: 'ABOVE',
    threshold: 80,
    percentage: 10,
    window: 300,
    anomalyDetection: false,
    channels: [],
  });

  useEffect(() => {
    if (alertId && isEditing) {
      fetchAlert();
    }
  }, [alertId, isEditing]);

  async function fetchAlert() {
    try {
      const response = await fetch(`/api/alerts/${alertId}`);
      if (!response.ok) throw new Error('Failed to fetch alert');
      const alert = await response.json();
      setFormData(alert);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch alert');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const url = isEditing ? `/api/alerts/${alertId}` : '/api/alerts';
      const method = isEditing ? 'PUT' : 'POST';
      const userId = 'user-1'; // TODO: Get from auth context

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          userId,
        }),
      });

      if (!response.ok) throw new Error('Failed to save alert');
      onSave?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save alert');
    } finally {
      setSubmitting(false);
    }
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target as any;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? (e.target as HTMLInputElement).checked
          : type === 'number'
          ? parseFloat(value)
          : value,
    }));
  };

  const addChannel = () => {
    setFormData((prev) => ({
      ...prev,
      channels: [
        ...prev.channels,
        { type: 'EMAIL', config: { recipient: '' } },
      ],
    }));
  };

  const removeChannel = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      channels: prev.channels.filter((_, i) => i !== index),
    }));
  };

  const updateChannel = (
    index: number,
    field: string,
    value: string | Record<string, string>
  ) => {
    setFormData((prev) => {
      const newChannels = [...prev.channels];
      if (field === 'type') {
        newChannels[index] = {
          type: value as any,
          config: newChannels[index].config,
        };
      } else {
        newChannels[index].config = value as Record<string, string>;
      }
      return { ...prev, channels: newChannels };
    });
  };

  if (loading) {
    return <div className="text-center p-4">Loading...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
      {error && (
        <div className="bg-red-900/20 border border-red-700 text-red-200 p-4 rounded">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Alert Name *
        </label>
        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          required
          className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600 focus:outline-none focus:border-blue-500"
          placeholder="e.g., High CPU Usage"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Description
        </label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600 focus:outline-none focus:border-blue-500"
          placeholder="Alert description"
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Metric Target *
          </label>
          <input
            type="text"
            name="metricTarget"
            value={formData.metricTarget}
            onChange={handleInputChange}
            required
            className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600 focus:outline-none focus:border-blue-500"
            placeholder="e.g., cpu-usage"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Condition *
          </label>
          <select
            name="condition"
            value={formData.condition}
            onChange={handleInputChange}
            className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600 focus:outline-none focus:border-blue-500"
          >
            <option value="ABOVE">Above</option>
            <option value="BELOW">Below</option>
            <option value="PERCENT_CHANGE">Percent Change</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-white mb-2">
            Threshold *
          </label>
          <input
            type="number"
            name="threshold"
            value={formData.threshold}
            onChange={handleInputChange}
            required
            className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600 focus:outline-none focus:border-blue-500"
            placeholder="80"
          />
        </div>

        {formData.condition === 'PERCENT_CHANGE' && (
          <div>
            <label className="block text-sm font-medium text-white mb-2">
              Percentage Change %
            </label>
            <input
              type="number"
              name="percentage"
              value={formData.percentage}
              onChange={handleInputChange}
              className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600 focus:outline-none focus:border-blue-500"
              placeholder="10"
            />
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-white mb-2">
          Time Window (seconds)
        </label>
        <input
          type="number"
          name="window"
          value={formData.window}
          onChange={handleInputChange}
          className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600 focus:outline-none focus:border-blue-500"
          placeholder="300"
        />
      </div>

      <div>
        <label className="flex items-center text-sm font-medium text-white">
          <input
            type="checkbox"
            name="anomalyDetection"
            checked={formData.anomalyDetection}
            onChange={handleInputChange}
            className="mr-2"
          />
          Enable Anomaly Detection
        </label>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <label className="block text-sm font-medium text-white">
            Notification Channels *
          </label>
          <Button
            type="button"
            variant="outline"
            onClick={addChannel}
            size="sm"
          >
            Add Channel
          </Button>
        </div>

        {formData.channels.length === 0 ? (
          <div className="text-sm text-neutral-400 p-4 bg-neutral-800 rounded">
            No channels configured. Add at least one to receive notifications.
          </div>
        ) : (
          <div className="space-y-4">
            {formData.channels.map((channel, index) => (
              <ChannelConfig
                key={index}
                channel={channel}
                onUpdate={(field, value) =>
                  updateChannel(index, field, value)
                }
                onRemove={() => removeChannel(index)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : isEditing ? 'Update Alert' : 'Create Alert'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => window.history.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

interface ChannelConfigProps {
  channel: { type: string; config: Record<string, string> };
  onUpdate: (field: string, value: string | Record<string, string>) => void;
  onRemove: () => void;
}

function ChannelConfig({ channel, onUpdate, onRemove }: ChannelConfigProps) {
  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onUpdate('type', e.target.value);
  };

  const handleConfigChange = (field: string, value: string) => {
    onUpdate('config', { ...channel.config, [field]: value });
  };

  return (
    <div className="bg-neutral-800 p-4 rounded space-y-3">
      <div className="flex gap-4 items-end">
        <div className="flex-1">
          <label className="block text-sm font-medium text-white mb-2">
            Channel Type
          </label>
          <select
            value={channel.type}
            onChange={handleTypeChange}
            className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600"
          >
            <option value="EMAIL">Email</option>
            <option value="SLACK">Slack</option>
            <option value="WEBHOOK">Webhook</option>
          </select>
        </div>

        <Button type="button" variant="outline" onClick={onRemove} size="sm">
          Remove
        </Button>
      </div>

      {channel.type === 'EMAIL' && (
        <input
          type="email"
          value={channel.config.recipient || ''}
          onChange={(e) => handleConfigChange('recipient', e.target.value)}
          placeholder="recipient@example.com"
          className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600"
        />
      )}

      {channel.type === 'SLACK' && (
        <input
          type="url"
          value={channel.config.webhookUrl || ''}
          onChange={(e) => handleConfigChange('webhookUrl', e.target.value)}
          placeholder="https://hooks.slack.com/services/..."
          className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600"
        />
      )}

      {channel.type === 'WEBHOOK' && (
        <>
          <input
            type="url"
            value={channel.config.url || ''}
            onChange={(e) => handleConfigChange('url', e.target.value)}
            placeholder="https://example.com/webhook"
            className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600"
          />
          <input
            type="text"
            value={channel.config.headers || ''}
            onChange={(e) => handleConfigChange('headers', e.target.value)}
            placeholder="Custom headers (JSON)"
            className="w-full px-3 py-2 bg-neutral-700 text-white rounded border border-neutral-600"
          />
        </>
      )}
    </div>
  );
}
