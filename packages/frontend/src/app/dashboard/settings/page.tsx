'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { useApiTokens, useCreateApiToken } from '@/hooks/use-api-token'
import { MoreHorizontal, Plus, Key, Copy, Eye, EyeOff } from 'lucide-react'
import { CreateApiTokenDialog } from '@/components/settings/create-api-token-dialog'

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

export default function SettingsPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const { tokens, isLoading, error } = useApiTokens()
  const createToken = useCreateApiToken()

  const handleCopyToken = (token: string) => {
    navigator.clipboard.writeText(token)
    // You could add a toast notification here
  }

  if (isLoading) {
    return <div>Loading API tokens...</div>
  }

  if (error) {
    return <div>Error loading API tokens: {error.message}</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">API Tokens</h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage API tokens for programmatic access to your workspace
          </p>
        </div>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Token
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Tokens</CardTitle>
          <CardDescription>
            These tokens provide programmatic access to your workspace resources
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tokens && tokens.length > 0 ? (
            <div className="space-y-4">
              {tokens.map((token: ApiToken) => (
                <div
                  key={token.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Key className="h-4 w-4 text-blue-600" />
                    </div>
                    <div>
                      <div className="font-medium">{token.name}</div>
                      <div className="text-sm text-gray-600">
                        Created {new Date(token.createdAt).toLocaleDateString()}
                        {token.lastUsedAt && (
                          <span> • Last used {new Date(token.lastUsedAt).toLocaleDateString()}</span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        {token.permissions.map((permission) => (
                          <Badge key={permission} variant="outline" className="text-xs">
                            {permission}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyToken(token.token)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>View Details</DropdownMenuItem>
                        <DropdownMenuItem>Regenerate Token</DropdownMenuItem>
                        <DropdownMenuItem className="text-red-600">
                          Revoke Token
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Key className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No API tokens yet</h3>
              <p className="text-gray-600 mb-4">
                Create your first API token to enable programmatic access
              </p>
              <Button 
                variant="outline"
                onClick={() => setIsCreateDialogOpen(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create API Token
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <CreateApiTokenDialog 
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
      />
    </div>
  )
}