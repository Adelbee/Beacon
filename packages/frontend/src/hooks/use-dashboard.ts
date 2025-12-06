import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Dashboard, DashboardWidget } from '@/store/useDashboardStore'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

export function useDashboards(workspaceId: string) {
  return useQuery({
    queryKey: ['dashboards', workspaceId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${API_BASE}/workspaces/${workspaceId}/dashboards`
      )
      return data as Dashboard[]
    },
    enabled: !!workspaceId,
  })
}

export function useDashboard(workspaceId: string, dashboardId?: string) {
  return useQuery({
    queryKey: ['dashboard', workspaceId, dashboardId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${API_BASE}/workspaces/${workspaceId}/dashboards/${dashboardId}`
      )
      return data as Dashboard
    },
    enabled: !!workspaceId && !!dashboardId,
  })
}

export function useCreateDashboard(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      name: string
      description?: string
      isDefault?: boolean
    }) => {
      const { data: response } = await axios.post(
        `${API_BASE}/workspaces/${workspaceId}/dashboards`,
        data
      )
      return response as Dashboard
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['dashboards', workspaceId],
      })
    },
  })
}

export function useUpdateDashboard(workspaceId: string, dashboardId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Partial<Dashboard>) => {
      const { data: response } = await axios.patch(
        `${API_BASE}/workspaces/${workspaceId}/dashboards/${dashboardId}`,
        data
      )
      return response as Dashboard
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['dashboard', workspaceId, dashboardId],
      })
      queryClient.invalidateQueries({
        queryKey: ['dashboards', workspaceId],
      })
    },
  })
}

export function useDeleteDashboard(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (dashboardId: string) => {
      await axios.delete(
        `${API_BASE}/workspaces/${workspaceId}/dashboards/${dashboardId}`
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['dashboards', workspaceId],
      })
    },
  })
}

export function useCreateWidget(
  workspaceId: string,
  dashboardId: string
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      metricId?: string
      type: string
      title: string
      description?: string
      position: number
      width: number
      height: number
      config?: Record<string, any>
    }) => {
      const { data: response } = await axios.post(
        `${API_BASE}/workspaces/${workspaceId}/dashboards/${dashboardId}/widgets`,
        data
      )
      return response as DashboardWidget
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['dashboard', workspaceId, dashboardId],
      })
    },
  })
}

export function useUpdateWidget(workspaceId: string, widgetId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Partial<DashboardWidget>) => {
      const { data: response } = await axios.patch(
        `${API_BASE}/workspaces/${workspaceId}/widgets/${widgetId}`,
        data
      )
      return response as DashboardWidget
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      })
    },
  })
}

export function useDeleteWidget(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (widgetId: string) => {
      await axios.delete(
        `${API_BASE}/workspaces/${workspaceId}/widgets/${widgetId}`
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['dashboard'],
      })
    },
  })
}
