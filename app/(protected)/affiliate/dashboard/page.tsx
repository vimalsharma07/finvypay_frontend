'use client';

import { Fragment, useState } from 'react';
import { Container } from '@/components/common/container';
import { DateRangeFilter } from '@/components/ui/date-range-filter';
import { DateRange } from 'react-day-picker';
import { AffiliateDashboardContent } from './components';

/**
 * Affiliate Dashboard — sky theme aligned with merchant Home Hub.
 * Default: no date filter. Optional range in header.
 */
export default function AffiliateDashboardPage() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);

  return (
    <Fragment>
      <Container>
        <div className="mt-1 overflow-hidden rounded-2xl border border-sky-100 bg-[linear-gradient(135deg,#f0f9ff_0%,#ffffff_55%,#f8fafc_100%)] px-5 py-5 sm:px-6 dark:border-sky-900/40 dark:bg-[linear-gradient(135deg,#0c1929_0%,#0f172a_60%,#082f49_100%)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-600/80 dark:text-sky-300/80">
                Overview
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
                Home Hub
              </h1>
              <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
                Soft snapshot of partner payment health for the selected dates.
              </p>
            </div>
            <DateRangeFilter
              value={dateRange}
              onChange={setDateRange}
              placeholder="From — To (optional)"
              numberOfMonths={2}
            />
          </div>
        </div>
      </Container>
      <Container className="py-5 lg:py-7">
        <AffiliateDashboardContent dateRange={dateRange} />
      </Container>
    </Fragment>
  );
}
