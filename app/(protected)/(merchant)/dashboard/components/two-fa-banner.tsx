'use client';

import { Button } from '@/components/ui/button';
import { Shield, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface TwoFaBannerProps {
  show?: boolean;
}

export function TwoFaBanner({ show = true }: TwoFaBannerProps) {
  if (!show) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-slate-800 dark:bg-card">
      <div className="flex items-start gap-3 sm:items-center">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <Shield className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Secure your account
          </p>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Turn on two-factor authentication for an extra layer of protection.
          </p>
        </div>
      </div>
      <Button variant="outline" size="sm" className="shrink-0 gap-1.5 border-slate-200" asChild>
        <Link href="/profile">
          Enable 2FA
          <ArrowRight className="size-3.5" />
        </Link>
      </Button>
    </div>
  );
}
