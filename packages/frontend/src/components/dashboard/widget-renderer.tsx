'use client'

import React from 'react'
import { DashboardWidget } from '@/store/useDashboardStore'
import { WidgetCard } from './widget-card'
import { WidgetLineChart } from './widget-line-chart'
import { WidgetBarChart } from './widget-bar-chart'
import { WidgetTable } from './widget-table'

interface WidgetRendererProps {
  widget: DashboardWidget
  onEdit?: (widget: DashboardWidget) => void
  onDelete?: (widgetId: string) => void
  onDrillDown?: (data: any) => void
  editMode?: boolean
}

export function WidgetRenderer({
  widget,
  onEdit,
  onDelete,
  onDrillDown,
  editMode = false,
}: WidgetRendererProps) {
  switch (widget.type) {
    case 'card':
      return (
        <WidgetCard
          widget={widget}
          onEdit={onEdit}
          onDelete={onDelete}
          editMode={editMode}
        />
      )
    case 'line_chart':
      return (
        <WidgetLineChart
          widget={widget}
          onEdit={onEdit}
          onDelete={onDelete}
          onDrillDown={onDrillDown}
          editMode={editMode}
        />
      )
    case 'bar_chart':
      return (
        <WidgetBarChart
          widget={widget}
          onEdit={onEdit}
          onDelete={onDelete}
          onDrillDown={onDrillDown}
          editMode={editMode}
        />
      )
    case 'table':
      return (
        <WidgetTable
          widget={widget}
          onEdit={onEdit}
          onDelete={onDelete}
          editMode={editMode}
        />
      )
    default:
      return null
  }
}
