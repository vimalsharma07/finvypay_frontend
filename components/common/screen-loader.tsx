'use client';

import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';

type ScreenLoaderProps = {
  /** Short status under the logo (default: Loading) */
  label?: string;
  className?: string;
};

/**
 * Full-screen boot / auth gate loader — sky theme, no “redirect” copy.
 */
export function ScreenLoader({ label = 'Loading', className }: ScreenLoaderProps) {
  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center',
        'bg-[linear-gradient(160deg,#f0f9ff_0%,#ffffff_45%,#f8fafc_100%)]',
        'dark:bg-[linear-gradient(160deg,#0c1929_0%,#0f172a_55%,#082f49_100%)]',
        className,
      )}
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative flex size-16 items-center justify-center">
          <span className="absolute inset-0 rounded-2xl border-2 border-sky-200/80 dark:border-sky-800/60" />
          <span className="absolute inset-0 animate-spin rounded-2xl border-2 border-transparent border-t-sky-500 dark:border-t-sky-400" />
          <img
            className="relative h-7 w-auto dark:hidden"
            src={toAbsoluteUrl('/media/app/lancpay.png')}
            alt="LancPay"
          />
          <img
            className="relative hidden h-7 w-auto dark:block"
            src={toAbsoluteUrl('/media/app/lancpay-dark.png')}
            alt="LancPay"
          />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">Please wait a moment</p>
        </div>
      </div>
    </div>
  );
}
