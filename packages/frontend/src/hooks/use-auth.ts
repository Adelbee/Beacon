'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'

interface User {
  id: string
  email: string
  name?: string
  avatarUrl?: string
  createdAt: string
  updatedAt: string
}

interface AuthResponse {
  user: User
  token: string
  workspace?: any
}

export function useSignUp() {
  return useMutation({
    mutationFn: async (userData: { email: string; password: string; name?: string }) => {
      const response = await axios.post<AuthResponse>(`${API_URL}/auth/signup`, userData)
      return response.data
    },
    onSuccess: (data) => {
      localStorage.setItem('auth_token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
    },
  })
}

export function useSignIn() {
  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const response = await axios.post<AuthResponse>(`${API_URL}/auth/signin`, credentials)
      return response.data
    },
    onSuccess: (data) => {
      localStorage.setItem('auth_token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
    },
  })
}

export function useSignOut() {
  const router = useRouter()
  
  return useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem('auth_token')
      if (token) {
        await axios.post(`${API_URL}/auth/signout`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        })
      }
    },
    onSuccess: () => {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user')
      router.push('/auth/signin')
    },
  })
}

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const token = localStorage.getItem('auth_token')
      if (!token) return null

      try {
        const response = await axios.get<{ user: User }>(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        return response.data.user
      } catch (error) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('user')
        return null
      }
    },
    onSuccess: (data) => {
      setUser(data)
      setIsLoading(false)
    },
    onError: () => {
      setUser(null)
      setIsLoading(false)
    },
  })

  return { user, isLoading }
}