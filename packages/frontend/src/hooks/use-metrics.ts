import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

export interface Metric {
  id: string
  name: string
  description?: string
  query: string
  type: 'number' | 'trend' | 'series'
  connectorId: string
  workspaceId: string
  data: MetricData[]
  createdAt: string
  updatedAt: string
}

export interface MetricData {
  id: string
  metricId: string
  value: any
  timestamp: string
  metadata?: Record<string, any>
}

export function useMetrics(workspaceId: string) {
  return useQuery({
    queryKey: ['metrics', workspaceId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${API_BASE}/workspaces/${workspaceId}/metrics`
      )
      return data as Metric[]
    },
    enabled: !!workspaceId,
  })
}

export function useMetric(workspaceId: string, metricId?: string) {
  return useQuery({
    queryKey: ['metric', workspaceId, metricId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${API_BASE}/workspaces/${workspaceId}/metrics/${metricId}`
      )
      return data as Metric
    },
    enabled: !!workspaceId && !!metricId,
  })
}

export function useMetricData(workspaceId: string, metricId?: string) {
  return useQuery({
    queryKey: ['metricData', workspaceId, metricId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${API_BASE}/workspaces/${workspaceId}/metrics/${metricId}/data`
      )
      return data as MetricData[]
    },
    enabled: !!workspaceId && !!metricId,
    refetchInterval: 30000,
  })
}

export function useCreateMetric(workspaceId: string, connectorId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      name: string
      description?: string
      query: string
      type: string
    }) => {
      const { data: response } = await axios.post(
        `${API_BASE}/workspaces/${workspaceId}/connectors/${connectorId}/metrics`,
        data
      )
      return response as Metric
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['metrics', workspaceId],
      })
    },
  })
}

export function useUpdateMetric(workspaceId: string, metricId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Partial<Metric>) => {
      const { data: response } = await axios.patch(
        `${API_BASE}/workspaces/${workspaceId}/metrics/${metricId}`,
        data
      )
      return response as Metric
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['metric', workspaceId, metricId],
      })
      queryClient.invalidateQueries({
        queryKey: ['metrics', workspaceId],
      })
    },
  })
}

export function useDeleteMetric(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (metricId: string) => {
      await axios.delete(
        `${API_BASE}/workspaces/${workspaceId}/metrics/${metricId}`
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['metrics', workspaceId],
      })
    },
  })
}
