import { create } from 'zustand'

export interface DashboardWidget {
  id: string
  dashboardId: string
  metricId?: string
  type: 'card' | 'line_chart' | 'bar_chart' | 'table'
  title: string
  description?: string
  position: number
  width: number
  height: number
  config: Record<string, any>
  metric?: {
    id: string
    name: string
    type: string
    data: any[]
  }
}

export interface Dashboard {
  id: string
  name: string
  description?: string
  workspaceId: string
  layout: Record<string, any>
  isDefault: boolean
  widgets: DashboardWidget[]
  createdAt: string
  updatedAt: string
}

interface DashboardState {
  currentDashboard: Dashboard | null
  dashboards: Dashboard[]
  editMode: boolean
  selectedWidget: DashboardWidget | null
  showWidgetModal: boolean
  isLoading: boolean
  error: string | null

  setCurrentDashboard: (dashboard: Dashboard | null) => void
  setDashboards: (dashboards: Dashboard[]) => void
  setEditMode: (enabled: boolean) => void
  setSelectedWidget: (widget: DashboardWidget | null) => void
  setShowWidgetModal: (show: boolean) => void
  addWidget: (widget: DashboardWidget) => void
  removeWidget: (widgetId: string) => void
  updateWidget: (widgetId: string, updates: Partial<DashboardWidget>) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  resetError: () => void
}

export const useDashboardStore = create<DashboardState>((set) => ({
  currentDashboard: null,
  dashboards: [],
  editMode: false,
  selectedWidget: null,
  showWidgetModal: false,
  isLoading: false,
  error: null,

  setCurrentDashboard: (dashboard) =>
    set({ currentDashboard: dashboard }),

  setDashboards: (dashboards) =>
    set({ dashboards }),

  setEditMode: (enabled) =>
    set({ editMode: enabled }),

  setSelectedWidget: (widget) =>
    set({ selectedWidget: widget }),

  setShowWidgetModal: (show) =>
    set({ showWidgetModal: show }),

  addWidget: (widget) =>
    set((state) => {
      if (!state.currentDashboard) return state
      return {
        currentDashboard: {
          ...state.currentDashboard,
          widgets: [...state.currentDashboard.widgets, widget],
        },
      }
    }),

  removeWidget: (widgetId) =>
    set((state) => {
      if (!state.currentDashboard) return state
      return {
        currentDashboard: {
          ...state.currentDashboard,
          widgets: state.currentDashboard.widgets.filter(
            (w) => w.id !== widgetId
          ),
        },
      }
    }),

  updateWidget: (widgetId, updates) =>
    set((state) => {
      if (!state.currentDashboard) return state
      return {
        currentDashboard: {
          ...state.currentDashboard,
          widgets: state.currentDashboard.widgets.map((w) =>
            w.id === widgetId ? { ...w, ...updates } : w
          ),
        },
      }
    }),

  setLoading: (loading) =>
    set({ isLoading: loading }),

  setError: (error) =>
    set({ error }),

  resetError: () =>
    set({ error: null }),
}))
