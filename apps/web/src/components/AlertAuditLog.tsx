'use client';

import { useState, useEffect } from 'react';
import { Button } from '@beacon/ui';

interface AlertEvent {
  id: string;
  userId: string;
  alertId: string;
  status: 'TRIGGERED' | 'SENT' | 'FAILED' | 'ACKNOWLEDGED';
  metricValue: number;
  threshold: number;
  message?: string;
  error?: string;
  createdAt: string;
}

interface AlertAuditLogProps {
  alertId?: string;
  userId?: string;
}

export function AlertAuditLog({ alertId, userId }: AlertAuditLogProps) {
  const [events, setEvents] = useState<AlertEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(50);

  useEffect(() => {
    fetchEvents();
  }, [alertId, userId, limit]);

  async function fetchEvents() {
    try {
      setLoading(true);

      if (alertId) {
        const url = `/api/alerts/${alertId}/events?limit=${limit}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch events');
        const data = await response.json();
        setEvents(data);
      } else if (userId) {
        const url = `/api/events?userId=${userId}&limit=${limit}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch events');
        const data = await response.json();
        setEvents(data);
      }

      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch events');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  async function acknowledgeEvent(eventId: string) {
    try {
      const response = await fetch(`/api/events/${eventId}/acknowledge`, {
        method: 'PATCH',
      });
      if (!response.ok) throw new Error('Failed to acknowledge event');
      
      // Update local state
      setEvents(
        events.map((e) =>
          e.id === eventId ? { ...e, status: 'ACKNOWLEDGED' } : e
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to acknowledge event');
    }
  }

  const getStatusColor = (status: AlertEvent['status']) => {
    switch (status) {
      case 'TRIGGERED':
        return 'bg-blue-900/20 text-blue-200 border-blue-700';
      case 'SENT':
        return 'bg-green-900/20 text-green-200 border-green-700';
      case 'FAILED':
        return 'bg-red-900/20 text-red-200 border-red-700';
      case 'ACKNOWLEDGED':
        return 'bg-gray-900/20 text-gray-200 border-gray-700';
      default:
        return 'bg-neutral-900/20 text-neutral-200 border-neutral-700';
    }
  };

  if (loading) {
    return <div className="text-center p-4">Loading audit log...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Alert Audit Log</h2>
        <Button variant="outline" onClick={() => fetchEvents()} size="sm">
          Refresh
        </Button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700 text-red-200 p-4 rounded">
          {error}
        </div>
      )}

      {events.length === 0 ? (
        <div className="text-center p-8 bg-neutral-800 rounded text-neutral-400">
          No alert events to display.
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {events.map((event) => (
              <div
                key={event.id}
                className={`border rounded p-4 flex justify-between items-start ${getStatusColor(
                  event.status
                )}`}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-1 rounded text-xs font-semibold border ${getStatusColor(event.status)}`}>
                      {event.status}
                    </span>
                    <span className="text-sm text-neutral-300">
                      {new Date(event.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="text-sm space-y-1">
                    <p>
                      <span className="font-semibold">Metric Value:</span>{' '}
                      {event.metricValue}
                    </p>
                    <p>
                      <span className="font-semibold">Threshold:</span>{' '}
                      {event.threshold}
                    </p>
                    {event.message && (
                      <p>
                        <span className="font-semibold">Message:</span>{' '}
                        {event.message}
                      </p>
                    )}
                    {event.error && (
                      <p className="text-red-300">
                        <span className="font-semibold">Error:</span> {event.error}
                      </p>
                    )}
                  </div>
                </div>

                {event.status !== 'ACKNOWLEDGED' && (
                  <Button
                    variant="outline"
                    onClick={() => acknowledgeEvent(event.id)}
                    size="sm"
                  >
                    Acknowledge
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <Button
              variant="outline"
              onClick={() => setLimit(limit + 50)}
              size="sm"
            >
              Load More
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
