'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DashboardWidget } from '@/store/useDashboardStore'
import { Metric } from '@/hooks/use-metrics'

const widgetSchema = z.object({
  type: z.enum(['card', 'line_chart', 'bar_chart', 'table']),
  title: z.string().min(1),
  description: z.string().optional(),
  metricId: z.string().optional(),
  width: z.coerce.number().min(1).max(12),
  height: z.coerce.number().min(1),
})

type WidgetFormData = z.infer<typeof widgetSchema>

interface WidgetModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: any) => void
  widget?: DashboardWidget
  metrics: Metric[]
  isLoading?: boolean
}

export function WidgetModal({
  open,
  onOpenChange,
  onSave,
  widget,
  metrics,
  isLoading = false,
}: WidgetModalProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WidgetFormData>({
    resolver: zodResolver(widgetSchema),
    defaultValues: widget
      ? {
          type: widget.type,
          title: widget.title,
          description: widget.description,
          metricId: widget.metricId,
          width: widget.width,
          height: widget.height,
        }
      : {
          type: 'card',
          title: '',
          width: 2,
          height: 1,
        },
  })

  const watchType = watch('type')

  const onSubmit = handleSubmit((data) => {
    onSave(data)
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {widget ? 'Edit Widget' : 'Create Widget'}
          </DialogTitle>
          <DialogDescription>
            {widget
              ? 'Update widget settings'
              : 'Add a new widget to your dashboard'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="Widget title"
              {...register('title')}
            />
            {errors.title && (
              <p className="text-sm text-red-500">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Widget Type</Label>
            <Select
              value={watchType}
              onValueChange={(value) =>
                setValue('type', value as any)
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="card">Card (KPI)</SelectItem>
                <SelectItem value="line_chart">Line Chart</SelectItem>
                <SelectItem value="bar_chart">Bar Chart</SelectItem>
                <SelectItem value="table">Table</SelectItem>
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-sm text-red-500">{errors.type.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="metricId">Metric</Label>
            <Select
              defaultValue={watch('metricId')}
              onValueChange={(value) =>
                setValue('metricId', value)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a metric" />
              </SelectTrigger>
              <SelectContent>
                {metrics.map((metric) => (
                  <SelectItem key={metric.id} value={metric.id}>
                    {metric.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="Optional description"
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="width">Width (columns)</Label>
              <Input
                id="width"
                type="number"
                min="1"
                max="12"
                {...register('width')}
              />
              {errors.width && (
                <p className="text-sm text-red-500">{errors.width.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="height">Height (rows)</Label>
              <Input
                id="height"
                type="number"
                min="1"
                {...register('height')}
              />
              {errors.height && (
                <p className="text-sm text-red-500">{errors.height.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Widget'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
