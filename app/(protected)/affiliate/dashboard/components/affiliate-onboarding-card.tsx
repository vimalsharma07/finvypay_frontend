'use client';

import { Button } from '@/components/ui/button';
import { ArrowRight, Rocket, Sparkles } from 'lucide-react';
import Link from 'next/link';
import type { AffiliateOnboardingStatusData } from '@/lib/services/affiliate/onboarding';

interface AffiliateOnboardingCardProps {
  statusData: AffiliateOnboardingStatusData | null;
  loading?: boolean;
}

export function AffiliateOnboardingCard({
  statusData,
  loading = false,
}: AffiliateOnboardingCardProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-sky-100 bg-sky-50/40 px-5 py-6 dark:border-sky-900/40 dark:bg-sky-950/20">
        <div className="py-2 text-center text-sm text-slate-500">Loading…</div>
      </div>
    );
  }

  if (!statusData) return null;

  const isCompleted =
    statusData.status === 'completed' || statusData.currentStep >= statusData.totalSteps;
  if (isCompleted) return null;

  const isStarted = statusData.currentStep > 0;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-sky-200/80 bg-sky-50/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-sky-900/40 dark:bg-sky-950/20">
      <div className="flex items-start gap-3 sm:items-center">
        {!isStarted && (
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300">
            <Sparkles className="size-4" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            {isStarted ? 'Complete your KYC verification' : 'Your KYC is not complete'}
          </p>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {statusData.message ||
              (isStarted
                ? 'Continue onboarding to unlock partner features.'
                : 'Finish KYC to start referring merchants.')}
          </p>
        </div>
      </div>
      <Button
        variant="primary"
        size="sm"
        className="shrink-0 gap-1.5 rounded-xl shadow-sm shadow-sky-500/20"
        asChild
      >
        <Link href="/affiliate/onboarding">
          <Rocket className="size-3.5" />
          {isStarted ? 'Resume KYC' : 'Complete KYC'}
          <ArrowRight className="size-3.5" />
        </Link>
      </Button>
    </div>
  );
}
