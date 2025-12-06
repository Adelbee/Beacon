'use client';

import { useState, useEffect } from 'react';
import { Button } from '@beacon/ui';

interface AlertRule {
  id: string;
  name: string;
  description?: string;
  metricTarget: string;
  condition: 'ABOVE' | 'BELOW' | 'PERCENT_CHANGE';
  threshold: number;
  percentage?: number;
  window: number;
  enabled: boolean;
  channels: any[];
  createdAt: string;
  updatedAt: string;
}

export function AlertList() {
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAlerts();
  }, []);

  async function fetchAlerts() {
    try {
      setLoading(true);
      const response = await fetch('/api/alerts');
      if (!response.ok) throw new Error('Failed to fetch alerts');
      const data = await response.json();
      setAlerts(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch alerts');
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }

  async function deleteAlert(id: string) {
    try {
      const response = await fetch(`/api/alerts/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete alert');
      setAlerts(alerts.filter((a) => a.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete alert');
    }
  }

  if (loading) {
    return <div className="text-center p-4">Loading alerts...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Alerts</h2>
        <Button onClick={() => window.location.href = '/alerts/new'}>
          Create Alert
        </Button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700 text-red-200 p-4 rounded">
          {error}
        </div>
      )}

      {alerts.length === 0 ? (
        <div className="text-center p-8 bg-neutral-800 rounded text-neutral-400">
          No alerts configured. Create one to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="bg-neutral-800 p-4 rounded flex justify-between items-center"
            >
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-white">{alert.name}</h3>
                <p className="text-sm text-neutral-400">{alert.description}</p>
                <div className="mt-2 text-sm text-neutral-300">
                  <span>Metric: {alert.metricTarget}</span>
                  <span className="mx-2">•</span>
                  <span>
                    Condition: {alert.condition} {alert.threshold}
                  </span>
                  <span className="mx-2">•</span>
                  <span>{alert.channels.length} channel(s)</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => (window.location.href = `/alerts/${alert.id}`)}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  onClick={() => deleteAlert(alert.id)}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
