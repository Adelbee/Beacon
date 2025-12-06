import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'

export default async function KPIDashboardPage({
  params,
}: {
  params: { workspaceId: string; dashboardId: string }
}) {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <DashboardShell
      workspaceId={params.workspaceId}
      dashboardId={params.dashboardId}
    />
  )
}
