import { Button } from '@beacon/ui';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gradient-to-br from-neutral-900 to-neutral-800">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-white">Welcome to Beacon</h1>
          <p className="text-xl text-neutral-300">
            A modern full-stack platform scaffold
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg bg-neutral-800 p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">Frontend</h2>
            <ul className="text-sm text-neutral-300 space-y-2">
              <li>✓ Next.js 14</li>
              <li>✓ React 18</li>
              <li>✓ Tailwind CSS</li>
              <li>✓ TanStack Query</li>
              <li>✓ Zustand</li>
            </ul>
          </div>

          <div className="rounded-lg bg-neutral-800 p-6 space-y-3">
            <h2 className="text-lg font-semibold text-white">Backend</h2>
            <ul className="text-sm text-neutral-300 space-y-2">
              <li>✓ Fastify</li>
              <li>✓ TypeScript</li>
              <li>✓ Prisma ORM</li>
              <li>✓ PostgreSQL</li>
              <li>✓ Redis</li>
            </ul>
          </div>
        </div>

        <div className="flex gap-4 justify-center">
          <Button>Get Started</Button>
          <Button variant="outline">Learn More</Button>
        </div>

        <div className="text-center text-sm text-neutral-400">
          <p>
            Check out the documentation and start building amazing things!
          </p>
        </div>
      </div>
    </main>
  );
}
