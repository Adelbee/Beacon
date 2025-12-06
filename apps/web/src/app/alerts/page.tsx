import { AlertList } from '../../components/AlertManagement';
import { AlertAuditLog } from '../../components/AlertAuditLog';

export default function AlertsPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-neutral-900 to-neutral-800 p-8">
      <div className="max-w-6xl mx-auto space-y-12">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Alert Management</h1>
          <p className="text-neutral-300">
            Create and manage alerts for your KPIs
          </p>
        </div>

        <AlertList />

        <div className="mt-12">
          <AlertAuditLog />
        </div>
      </div>
    </main>
  );
}
