'use client'

import React from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { DashboardWidget } from '@/store/useDashboardStore'
import { WidgetRenderer } from './widget-renderer'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'

interface DraggableWidgetProps {
  widget: DashboardWidget
  onEdit?: (widget: DashboardWidget) => void
  onDelete?: (widgetId: string) => void
  onDrillDown?: (data: any) => void
  editMode?: boolean
}

function DraggableWidget({
  widget,
  onEdit,
  onDelete,
  onDrillDown,
  editMode = false,
}: DraggableWidgetProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: widget.id,
    disabled: !editMode,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    gridColumn: `span ${Math.min(widget.width, 12)}`,
    gridRow: `span ${widget.height}`,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...(editMode ? { ...attributes, ...listeners } : {})}
      className={editMode ? 'cursor-move' : ''}
    >
      <WidgetRenderer
        widget={widget}
        onEdit={onEdit}
        onDelete={onDelete}
        onDrillDown={onDrillDown}
        editMode={editMode}
      />
    </div>
  )
}

interface WidgetGridProps {
  widgets: DashboardWidget[]
  onEdit?: (widget: DashboardWidget) => void
  onDelete?: (widgetId: string) => void
  onDrillDown?: (data: any) => void
  onAddWidget?: () => void
  onReorder?: (widgets: DashboardWidget[]) => void
  editMode?: boolean
}

export function WidgetGrid({
  widgets,
  onEdit,
  onDelete,
  onDrillDown,
  onAddWidget,
  onReorder,
  editMode = false,
}: WidgetGridProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      distance: 8,
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = widgets.findIndex((w) => w.id === active.id)
      const newIndex = widgets.findIndex((w) => w.id === over.id)

      if (oldIndex !== -1 && newIndex !== -1) {
        const newWidgets = [...widgets]
        ;[newWidgets[oldIndex], newWidgets[newIndex]] = [
          newWidgets[newIndex],
          newWidgets[oldIndex],
        ]
        onReorder?.(newWidgets)
      }
    }
  }

  return (
    <div className="space-y-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={editMode ? handleDragEnd : undefined}
      >
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          }}
        >
          <SortableContext
            items={widgets.map((w) => w.id)}
            strategy={verticalListSortingStrategy}
            disabled={!editMode}
          >
            {widgets.map((widget) => (
              <DraggableWidget
                key={widget.id}
                widget={widget}
                onEdit={onEdit}
                onDelete={onDelete}
                onDrillDown={onDrillDown}
                editMode={editMode}
              />
            ))}
          </SortableContext>
        </div>
      </DndContext>

      {editMode && (
        <Button onClick={onAddWidget} className="w-full">
          <Plus className="w-4 h-4 mr-2" />
          Add Widget
        </Button>
      )}
    </div>
  )
}
