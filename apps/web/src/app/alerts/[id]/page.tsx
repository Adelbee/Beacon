'use client';

import { AlertForm } from '../../../components/AlertForm';
import { AlertAuditLog } from '../../../components/AlertAuditLog';
import { useRouter } from 'next/navigation';

export default function EditAlertPage({ params }: { params: { id: string } }) {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gradient-to-br from-neutral-900 to-neutral-800 p-8">
      <div className="max-w-4xl mx-auto space-y-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Edit Alert</h1>
          <p className="text-neutral-300">
            Modify your alert rule configuration
          </p>
        </div>

        <div className="max-w-2xl">
          <AlertForm
            alertId={params.id}
            isEditing
            onSave={() => {
              router.push('/alerts');
            }}
          />
        </div>

        <div>
          <AlertAuditLog alertId={params.id} />
        </div>
      </div>
    </main>
  );
}
