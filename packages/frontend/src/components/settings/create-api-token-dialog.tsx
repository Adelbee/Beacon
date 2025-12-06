'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateApiToken } from '@/hooks/use-api-token'
import { Checkbox } from '@/components/ui/checkbox'

const createApiTokenSchema = z.object({
  name: z.string().min(1, 'Token name is required'),
  permissions: z.array(z.string()).min(1, 'At least one permission is required'),
  expiresAt: z.string().optional(),
})

type CreateApiTokenForm = z.infer<typeof createApiTokenSchema>

interface CreateApiTokenDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const availablePermissions = [
  { id: 'read:workspaces', label: 'Read Workspaces' },
  { id: 'write:workspaces', label: 'Write Workspaces' },
  { id: 'read:members', label: 'Read Members' },
  { id: 'write:members', label: 'Write Members' },
  { id: 'read:invitations', label: 'Read Invitations' },
  { id: 'write:invitations', label: 'Write Invitations' },
]

export function CreateApiTokenDialog({ open, onOpenChange }: CreateApiTokenDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [createdToken, setCreatedToken] = useState<string | null>(null)
  const createApiToken = useCreateApiToken()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateApiTokenForm>({
    resolver: zodResolver(createApiTokenSchema),
    defaultValues: {
      permissions: []
    }
  })

  const selectedPermissions = watch('permissions')

  const handlePermissionChange = (permissionId: string, checked: boolean) => {
    const currentPermissions = selectedPermissions || []
    if (checked) {
      setValue('permissions', [...currentPermissions, permissionId])
    } else {
      setValue('permissions', currentPermissions.filter(p => p !== permissionId))
    }
  }

  const onSubmit = async (data: CreateApiTokenForm) => {
    setIsLoading(true)
    try {
      // For now, we'll use a hardcoded workspace ID
      // In a real app, you'd get this from current workspace context
      const result = await createApiToken.mutateAsync({
        name: data.name,
        workspaceId: 'current-workspace-id', // This should come from context
        permissions: data.permissions,
        expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString() : undefined
      })
      
      setCreatedToken(result.token)
    } catch (error: any) {
      setError('root', { 
        message: error.response?.data?.error || 'An error occurred while creating API token' 
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    if (!isLoading) {
      reset()
      setCreatedToken(null)
      onOpenChange(false)
    }
  }

  const handleCopyToken = () => {
    if (createdToken) {
      navigator.clipboard.writeText(createdToken)
      // You could add a toast notification here
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {createdToken ? 'API Token Created' : 'Create API Token'}
          </DialogTitle>
        </DialogHeader>

        {createdToken ? (
          <div className="space-y-4">
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm font-medium text-green-800">Token created successfully</span>
              </div>
              <p className="text-xs text-green-700 mb-3">
                Copy this token now. You won't be able to see it again.
              </p>
              <div className="bg-white p-3 rounded border border-green-200 font-mono text-sm break-all">
                {createdToken}
              </div>
              <Button 
                className="w-full mt-3" 
                onClick={handleCopyToken}
              >
                Copy Token
              </Button>
            </div>
            <Button 
              variant="outline" 
              className="w-full"
              onClick={handleClose}
            >
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Token Name</Label>
              <Input
                id="name"
                placeholder="e.g., Production API Token"
                {...register('name')}
                disabled={isLoading}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-3">
              <Label>Permissions</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {availablePermissions.map((permission) => (
                  <div key={permission.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={permission.id}
                      checked={selectedPermissions?.includes(permission.id)}
                      onCheckedChange={(checked) => 
                        handlePermissionChange(permission.id, checked as boolean)
                      }
                    />
                    <Label 
                      htmlFor={permission.id} 
                      className="text-sm font-normal cursor-pointer"
                    >
                      {permission.label}
                    </Label>
                  </div>
                ))}
              </div>
              {errors.permissions && (
                <p className="text-sm text-destructive">{errors.permissions.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="expiresAt">Expiration Date (Optional)</Label>
              <Input
                id="expiresAt"
                type="date"
                {...register('expiresAt')}
                disabled={isLoading}
              />
              {errors.expiresAt && (
                <p className="text-sm text-destructive">{errors.expiresAt.message}</p>
              )}
            </div>

            {errors.root && (
              <p className="text-sm text-destructive">{errors.root.message}</p>
            )}

            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Create Token'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}