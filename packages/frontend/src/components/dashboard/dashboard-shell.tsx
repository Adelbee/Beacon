'use client'

import React, { useEffect, useState } from 'react'
import { useDashboard, useUpdateDashboard, useCreateWidget, useDeleteWidget } from '@/hooks/use-dashboard'
import { useMetrics } from '@/hooks/use-metrics'
import { useDashboardStore } from '@/store/useDashboardStore'
import { WidgetGrid } from './widget-grid'
import { WidgetModal } from './widget-modal'
import { Button } from '@/components/ui/button'
import { Edit2, Save, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

interface DashboardShellProps {
  workspaceId: string
  dashboardId: string
}

export function DashboardShell({
  workspaceId,
  dashboardId,
}: DashboardShellProps) {
  const { theme, setTheme } = useTheme()
  const [editMode, setEditMode] = useState(false)
  const [showWidgetModal, setShowWidgetModal] = useState(false)

  const { data: dashboard, isLoading } = useDashboard(workspaceId, dashboardId)
  const { data: metrics = [] } = useMetrics(workspaceId)
  const updateDashboardMutation = useUpdateDashboard(workspaceId, dashboardId)
  const createWidgetMutation = useCreateWidget(workspaceId, dashboardId)
  const deleteWidgetMutation = useDeleteWidget(workspaceId)

  const {
    currentDashboard,
    setCurrentDashboard,
    setEditMode: setStoreEditMode,
    setShowWidgetModal: setStoreShowWidgetModal,
  } = useDashboardStore()

  useEffect(() => {
    if (dashboard) {
      setCurrentDashboard(dashboard)
    }
  }, [dashboard, setCurrentDashboard])

  const handleToggleEditMode = () => {
    setEditMode(!editMode)
    setStoreEditMode(!editMode)
  }

  const handleAddWidget = () => {
    setShowWidgetModal(true)
    setStoreShowWidgetModal(true)
  }

  const handleSaveWidget = async (data: any) => {
    const position =
      currentDashboard?.widgets.length || 0
    
    await createWidgetMutation.mutateAsync({
      ...data,
      position,
      config: {},
    })

    setShowWidgetModal(false)
    setStoreShowWidgetModal(false)
  }

  const handleDeleteWidget = async (widgetId: string) => {
    await deleteWidgetMutation.mutateAsync(widgetId)
  }

  const handleReorderWidgets = async (widgets: any[]) => {
    const layout = {
      widgets: widgets.map((w, idx) => ({
        id: w.id,
        position: idx,
      })),
    }
    await updateDashboardMutation.mutateAsync({ layout })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    )
  }

  if (!currentDashboard) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-500">Dashboard not found</div>
      </div>
    )
  }

  return (
    <div className={theme === 'dark' ? 'dark' : ''}>
      <div className="min-h-screen bg-white dark:bg-gray-900">
        <div className="sticky top-0 z-40 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                {currentDashboard.name}
              </h1>
              {currentDashboard.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {currentDashboard.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setTheme(theme === 'dark' ? 'light' : 'dark')
                }
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </Button>

              {editMode ? (
                <Button
                  size="sm"
                  onClick={handleToggleEditMode}
                  className="gap-2"
                >
                  <Save className="w-4 h-4" />
                  Save Layout
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleEditMode}
                  className="gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </Button>
              )}
            </div>
          </div>
        </div>

        <main className="max-w-7xl mx-auto p-4">
          {currentDashboard.widgets.length > 0 ? (
            <WidgetGrid
              widgets={currentDashboard.widgets}
              editMode={editMode}
              onEdit={(widget) => {
                // TODO: Implement edit widget
              }}
              onDelete={handleDeleteWidget}
              onDrillDown={(data) => {
                // TODO: Implement drill-down modal
              }}
              onAddWidget={handleAddWidget}
              onReorder={handleReorderWidgets}
            />
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-4">
                No widgets added yet
              </p>
              {editMode && (
                <Button onClick={handleAddWidget}>
                  Add First Widget
                </Button>
              )}
            </div>
          )}
        </main>

        <WidgetModal
          open={showWidgetModal}
          onOpenChange={setShowWidgetModal}
          onSave={handleSaveWidget}
          metrics={metrics}
          isLoading={createWidgetMutation.isPending}
        />
      </div>
    </div>
  )
}
