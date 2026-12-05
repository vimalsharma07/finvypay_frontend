'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Step {
  number: number;
  title: string;
  subtitle: string;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: number;
}

export function StepIndicator({ steps, currentStep }: StepIndicatorProps) {
  const active = steps.find((s) => s.number === currentStep);
  const progress = Math.round(((currentStep - 1) / Math.max(steps.length - 1, 1)) * 100);

  return (
    <div className="rounded-xl border border-sky-100 bg-white p-4 shadow-[0_10px_28px_-20px_rgba(14,165,233,0.4)] dark:border-sky-900/40 dark:bg-card">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-300">
            Stage {currentStep} of {steps.length}
          </p>
          <h2 className="mt-1 truncate text-base font-semibold text-slate-800 dark:text-slate-50">
            {active?.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{active?.subtitle}</p>
        </div>
        <span className="shrink-0 rounded-md border border-sky-100 bg-sky-50 px-2 py-1 text-[11px] font-semibold tabular-nums text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300">
          {progress}%
        </span>
      </div>

      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-sky-100 dark:bg-sky-950/50">
        <div
          className="h-full rounded-full bg-sky-400 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ol className="flex flex-wrap gap-1.5">
        {steps.map((step) => {
          const isActive = step.number === currentStep;
          const isDone = step.number < currentStep;
          return (
            <li key={step.number}>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium',
                  isActive &&
                    'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-300',
                  isDone &&
                    'border-sky-200 bg-sky-500/10 text-sky-700 dark:border-sky-800 dark:text-sky-300',
                  !isActive &&
                    !isDone &&
                    'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-900/40',
                )}
                title={step.title}
              >
                {isDone ? <Check className="size-3" /> : <span className="tabular-nums">{step.number}</span>}
                <span className="hidden max-w-[7rem] truncate sm:inline">{step.title}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
