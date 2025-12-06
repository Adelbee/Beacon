'use client';

import { AlertForm } from '../../../components/AlertForm';
import { useRouter } from 'next/navigation';

export default function NewAlertPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-gradient-to-br from-neutral-900 to-neutral-800 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Create Alert</h1>
          <p className="text-neutral-300">
            Set up a new alert rule to monitor your KPIs
          </p>
        </div>

        <AlertForm
          onSave={() => {
            router.push('/alerts');
          }}
        />
      </div>
    </main>
  );
}
