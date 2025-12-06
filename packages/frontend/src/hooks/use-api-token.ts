'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

interface ApiToken {
  id: string
  name: string
  token: string
  userId: string
  workspaceId: string
  permissions: string[]
  lastUsedAt?: string
  expiresAt?: string
  createdAt: string
  updatedAt: string
}

export function useApiTokens(workspaceId?: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useQuery({
    queryKey: ['api-tokens', workspaceId],
    queryFn: async () => {
      if (!token) throw new Error('No authentication token')
      
      const url = workspaceId 
        ? `${API_URL}/tokens?workspaceId=${workspaceId}`
        : `${API_URL}/tokens`
        
      const response = await axios.get<ApiToken[]>(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    enabled: !!token,
  })
}

export function useCreateApiToken() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async (tokenData: { 
      name: string; 
      workspaceId: string; 
      permissions: string[]; 
      expiresAt?: string 
    }) => {
      if (!token) throw new Error('No authentication token')
      
      const response = await axios.post<ApiToken>(`${API_URL}/tokens`, tokenData, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-tokens'] })
    },
  })
}

export function useUpdateApiToken() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async ({ 
      tokenId, 
      data 
    }: { 
      tokenId: string; 
      data: Partial<ApiToken> 
    }) => {
      if (!token) throw new Error('No authentication token')
      
      const response = await axios.put<ApiToken>(`${API_URL}/tokens/${tokenId}`, data, {
        headers: { Authorization: `Bearer ${token}` }
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-tokens'] })
    },
  })
}

export function useDeleteApiToken() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async (tokenId: string) => {
      if (!token) throw new Error('No authentication token')
      
      await axios.delete(`${API_URL}/tokens/${tokenId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-tokens'] })
    },
  })
}

export function useRevokeApiToken() {
  const queryClient = useQueryClient()
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null

  return useMutation({
    mutationFn: async (tokenId: string) => {
      if (!token) throw new Error('No authentication token')
      
      await axios.post(`${API_URL}/tokens/${tokenId}/revoke`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-tokens'] })
    },
  })
}