import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

export interface Connector {
  id: string
  name: string
  type: string
  config: Record<string, any>
  workspaceId: string
  metrics?: any[]
  createdAt: string
  updatedAt: string
}

export function useConnectors(workspaceId: string) {
  return useQuery({
    queryKey: ['connectors', workspaceId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${API_BASE}/workspaces/${workspaceId}/connectors`
      )
      return data as Connector[]
    },
    enabled: !!workspaceId,
  })
}

export function useConnector(workspaceId: string, connectorId?: string) {
  return useQuery({
    queryKey: ['connector', workspaceId, connectorId],
    queryFn: async () => {
      const { data } = await axios.get(
        `${API_BASE}/workspaces/${workspaceId}/connectors/${connectorId}`
      )
      return data as Connector
    },
    enabled: !!workspaceId && !!connectorId,
  })
}

export function useCreateConnector(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: {
      name: string
      type: string
      config: Record<string, any>
    }) => {
      const { data: response } = await axios.post(
        `${API_BASE}/workspaces/${workspaceId}/connectors`,
        data
      )
      return response as Connector
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['connectors', workspaceId],
      })
    },
  })
}

export function useUpdateConnector(workspaceId: string, connectorId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Partial<Connector>) => {
      const { data: response } = await axios.patch(
        `${API_BASE}/workspaces/${workspaceId}/connectors/${connectorId}`,
        data
      )
      return response as Connector
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['connector', workspaceId, connectorId],
      })
      queryClient.invalidateQueries({
        queryKey: ['connectors', workspaceId],
      })
    },
  })
}

export function useDeleteConnector(workspaceId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (connectorId: string) => {
      await axios.delete(
        `${API_BASE}/workspaces/${workspaceId}/connectors/${connectorId}`
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['connectors', workspaceId],
      })
    },
  })
}
