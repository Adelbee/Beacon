'use client'

import React from 'react'
import { Trash2, Edit2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DashboardWidget } from '@/store/useDashboardStore'

interface WidgetCardProps {
  widget: DashboardWidget
  onEdit?: (widget: DashboardWidget) => void
  onDelete?: (widgetId: string) => void
  editMode?: boolean
}

export function WidgetCard({
  widget,
  onEdit,
  onDelete,
  editMode = false,
}: WidgetCardProps) {
  const value = widget.metric?.data?.[0]?.value ?? 'N/A'

  return (
    <Card className="p-6 relative group">
      {editMode && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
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
      <div className="space-y-2">
        <p className="text-sm text-gray-600">{widget.title}</p>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
        {widget.description && (
          <p className="text-xs text-gray-500">{widget.description}</p>
        )}
      </div>
    </Card>
  )
}
