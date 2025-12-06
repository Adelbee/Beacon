'use client'

import React from 'react'
import { Trash2, Edit2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DashboardWidget } from '@/store/useDashboardStore'

interface WidgetTableProps {
  widget: DashboardWidget
  onEdit?: (widget: DashboardWidget) => void
  onDelete?: (widgetId: string) => void
  editMode?: boolean
}

export function WidgetTable({
  widget,
  onEdit,
  onDelete,
  editMode = false,
}: WidgetTableProps) {
  const data = widget.metric?.data || []

  return (
    <Card className="p-6 relative group">
      {editMode && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 z-10">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit?.(widget)}
          >
            <Edit2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete?.(widget.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )}
      <div className="space-y-4">
        <div>
          <p className="font-semibold text-gray-900">{widget.title}</p>
          {widget.description && (
            <p className="text-sm text-gray-600">{widget.description}</p>
          )}
        </div>
        {data.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-2">Timestamp</th>
                  <th className="text-right py-2 px-2">Value</th>
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 10).map((row: any, idx: number) => (
                  <tr key={idx} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-2">
                      {new Date(row.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2 px-2 text-right">
                      {typeof row.value === 'number'
                        ? row.value.toFixed(2)
                        : row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500">No data available</p>
        )}
      </div>
    </Card>
  )
}
