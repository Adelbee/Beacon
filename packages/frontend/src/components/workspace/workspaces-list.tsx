'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useWorkspace } from '@/hooks/use-workspace'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface Workspace {
  id: string
  name: string
  description?: string
  slug: string
  createdAt: string
  updatedAt: string
}

export function WorkspacesList() {
  const { workspaces, isLoading, error } = useWorkspace()

  if (isLoading) {
    return <div>Loading workspaces...</div>
  }

  if (error) {
    return <div>Error loading workspaces: {error.message}</div>
  }

  if (!workspaces || workspaces.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No workspaces yet</h3>
          <p className="text-gray-600 mb-4">Create your first workspace to get started</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {workspaces.map((workspace: Workspace) => (
        <Card key={workspace.id} className="hover:shadow-md transition-shadow">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{workspace.name}</CardTitle>
              <Badge variant="secondary">Active</Badge>
            </div>
            {workspace.description && (
              <CardDescription>{workspace.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Created {new Date(workspace.createdAt).toLocaleDateString()}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.href = `/workspace/${workspace.slug}`}
              >
                Open
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}