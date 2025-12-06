'use client'

import React from 'react'
import { Trash2, Edit2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { DashboardWidget } from '@/store/useDashboardStore'

interface WidgetBarChartProps {
  widget: DashboardWidget
  onEdit?: (widget: DashboardWidget) => void
  onDelete?: (widgetId: string) => void
  onDrillDown?: (data: any) => void
  editMode?: boolean
}

export function WidgetBarChart({
  widget,
  onEdit,
  onDelete,
  onDrillDown,
  editMode = false,
}: WidgetBarChartProps) {
  const data = widget.metric?.data || []

  const chartData = data
    .reverse()
    .map((d: any) => ({
      timestamp: new Date(d.timestamp).toLocaleDateString(),
      value: typeof d.value === 'number' ? d.value : d.value.value || 0,
    }))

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
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="timestamp"
                style={{ fontSize: '12px' }}
              />
              <YAxis style={{ fontSize: '12px' }} />
              <Tooltip />
              <Bar
                dataKey="value"
                fill="#8b5cf6"
                onClick={(data) => onDrillDown?.(data)}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-sm text-gray-500">No data available</p>
        )}
      </div>
    </Card>
  )
}
