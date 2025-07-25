'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home(): JSX.Element {
  const router = useRouter();

  useEffect(() => {
    router.push('/auth/login');
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <p className="text-lg">Redirecting to login...</p>
    </main>
  );
}