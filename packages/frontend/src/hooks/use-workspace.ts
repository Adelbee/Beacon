'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

interface Workspace {
  id: string
  name: string
  description?: string
  slug: string
  createdAt: string
  updatedAt: string
}

export function useWorkspace() {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useQuery({
    queryKey: ['workspaces'],
    queryFn: async () => {
      if (!token) throw new Error('No authentication token')
      
      const response = await axios.get<Workspace[]>(`${API_URL}/workspaces`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    enabled: !!token,
  })
}

export function useCreateWorkspace() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async (workspaceData: { name: string; description?: string }) => {
      if (!token) throw new Error('No authentication token')
      
      const response = await axios.post<Workspace>(`${API_URL}/workspaces`, workspaceData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })
}

export function useUpdateWorkspace() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async ({ workspaceId, data }: { workspaceId: string; data: Partial<Workspace> }) => {
      if (!token) throw new Error('No authentication token')
      
      const response = await axios.put<Workspace>(`${API_URL}/workspaces/${workspaceId}`, data, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })
}

export function useDeleteWorkspace() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async (workspaceId: string) => {
      if (!token) throw new Error('No authentication token')
      
      await axios.delete(`${API_URL}/workspaces/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })
}

export function useWorkspaceMembers(workspaceId?: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useQuery({
    queryKey: ['workspace-members', workspaceId],
    queryFn: async () => {
      if (!token || !workspaceId) throw new Error('Missing authentication token or workspace ID')
      
      const response = await axios.get(`${API_URL}/workspaces/${workspaceId}/members`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    enabled: !!token && !!workspaceId,
  })
}

export function useInviteMember() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async (invitationData: { email: string; workspaceId: string; role?: string }) => {
      if (!token) throw new Error('No authentication token')
      
      const response = await axios.post(`${API_URL}/invitations`, invitationData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] })
      queryClient.invalidateQueries({ queryKey: ['workspace-members'] })
    },
  })
}