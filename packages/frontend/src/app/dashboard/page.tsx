import { Suspense } from 'react'
import { WorkspacesList } from '@/components/workspace/workspaces-list'
import { CreateWorkspaceButton } from '@/components/workspace/create-workspace-button'

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Your Workspaces</h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage your workspaces and collaborate with your team
          </p>
        </div>
        <CreateWorkspaceButton />
      </div>
      
      <Suspense fallback={<div>Loading workspaces...</div>}>
        <WorkspacesList />
      </Suspense>
    </div>
  )
}