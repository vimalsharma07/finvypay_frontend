'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ScreenLoader } from '@/components/common/screen-loader';

/**
 * Frontend Root Page — soft boot loader, then sign in.
 */
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/signin');
  }, [router]);

  return <ScreenLoader label="Preparing workspace" />;
}
