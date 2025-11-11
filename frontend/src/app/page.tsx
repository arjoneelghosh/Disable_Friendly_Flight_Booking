'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      router.push('/dashboard');
    } else {
      router.push('/auth/login');
    }
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen gradient-bg">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4 gradient-text">
          FlightFinder AI
        </h1>
        <p className="text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}
