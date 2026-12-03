'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Clock, AlertCircle, Rocket } from 'lucide-react';
import { OnboardingData } from '@/lib/services/user/onboarding';
import Link from 'next/link';

interface OnboardingCardProps {
  onboardingData: OnboardingData | null;
  loading?: boolean;
}

export function OnboardingCard({ onboardingData, loading = false }: OnboardingCardProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-6 dark:border-slate-800 dark:bg-card">
        <div className="py-2 text-center text-sm text-slate-500">Loading...</div>
      </div>
    );
  }

  if (!onboardingData) {
    return null;
  }

  const { user } = onboardingData;
  const profileStep = user?.profileStep ?? 0;
  const isStarted = profileStep > 0;
  const kycStatus = user?.kycStatus;

  // Don't show if onboarding is completed and approved
  if (profileStep >= 4 && kycStatus === 'approved') {
    return null;
  }

  // Show pending approval status
  if (kycStatus === 'agreement_received' || kycStatus === 'pending_for_approval') {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-amber-200/80 bg-amber-50/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-amber-900/40 dark:bg-amber-950/20">
        <div className="flex items-start gap-3 sm:items-center">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
            <Clock className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Pending admin approval
              </p>
              <span className="rounded-md border border-amber-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                Under review
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Your onboarding is submitted and waiting for review. We&apos;ll notify you when it&apos;s done.
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="shrink-0 gap-1.5 border-slate-200 bg-white" asChild>
          <Link href="/onboarding">
            View status
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>
    );
  }

  // Show rejected/declined status
  if (kycStatus === 'rejected' || kycStatus === 'declined') {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-red-200/80 bg-red-50/40 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-red-900/40 dark:bg-red-950/20">
        <div className="flex items-start gap-3 sm:items-center">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
            <AlertCircle className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Application needs attention
              </p>
              <span className="rounded-md border border-red-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
                Action required
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Please review your application status or contact support for next steps.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 border-slate-200 bg-white" asChild>
            <Link href="/onboarding">
              View details
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5 border-slate-200 bg-white" asChild>
            <Link href="/support">Contact support</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Regular onboarding card (incomplete or in progress)
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-sky-200/80 bg-sky-50/40 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-sky-900/40 dark:bg-sky-950/20">
      <div className="flex items-start gap-3 sm:items-center">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
          <Rocket className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            {isStarted ? 'Finish profile verification' : 'Complete your setup'}
          </p>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {isStarted
              ? 'Continue onboarding to unlock full payment features.'
              : 'Verify your profile to start processing transactions.'}
          </p>
        </div>
      </div>
      <Button
        variant="primary"
        size="sm"
        className="shrink-0 gap-1.5 bg-sky-500 text-white hover:bg-sky-600"
        asChild
      >
        <Link href="/onboarding">
          {isStarted ? 'Resume' : 'Start'}
          <ArrowRight className="size-3.5" />
        </Link>
      </Button>
    </div>
  );
}
