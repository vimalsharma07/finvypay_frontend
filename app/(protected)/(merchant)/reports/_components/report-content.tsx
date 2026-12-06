'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { getReport } from '@/lib/services/user/reports';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { normalizeReportData } from '@/lib/utils/report-utils';
import { toast } from 'sonner';
import { DateRangeFilter } from '@/components/ui/date-range-filter';
import { defaultDateRange } from './report-filters';
import { ReportDataTable } from './report-data-table';
import type { MerchantReportTypeConfig } from '@/config/reports/merchant-report-types';

export interface ReportContentProps {
  config: MerchantReportTypeConfig;
}

export function ReportContent({ config }: ReportContentProps) {
  const [data, setData] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => defaultDateRange());

  const formatDateForAPI = (date: Date | undefined): string => {
    if (!date) return '';
    return format(date, 'yyyy-MM-dd');
  };

  const fetchReport = async (startDate: string, endDate: string) => {
    setLoading(true);
    try {
      const response = await getReport(config.apiType, startDate, endDate);
      handleApiResponse(response, {
        onSuccess: (res) => {
          if (res?.success !== false && res?.data !== undefined) {
            setData(normalizeReportData(res.data, config.slug));
          } else {
            setData([]);
          }
        },
        onError: (errorMessage) => {
          console.error('Failed to fetch report:', errorMessage);
          toast.error(errorMessage || 'Failed to load report data');
          setData([]);
        },
      });
    } catch (error) {
      console.error('Report fetch error:', error);
      toast.error('Unexpected error while loading report data');
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dateRange?.from && dateRange?.to) {
      const startDate = formatDateForAPI(dateRange.from);
      const endDate = formatDateForAPI(dateRange.to);
      fetchReport(startDate, endDate);
    }
  }, [dateRange?.from, dateRange?.to, config.apiType]);

  return (
    <div className="min-w-0 space-y-4">
      <div className="rounded-2xl border border-sky-200/70 bg-linear-to-r from-sky-50 via-white to-slate-50 px-4 py-3 dark:border-sky-900/40 dark:from-sky-950/40 dark:via-slate-950 dark:to-slate-950">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-700/80 dark:text-sky-300/80">
              Date range
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Refresh {config.title.toLowerCase()} for the selected window.
            </p>
          </div>
          <DateRangeFilter
            value={dateRange}
            onChange={setDateRange}
            defaultRange={defaultDateRange()}
            placeholder="From — To"
            numberOfMonths={2}
          />
        </div>
      </div>
      <ReportDataTable
        data={data}
        loading={loading}
        title={config.title}
        reportSlug={config.slug}
        emptyMessage="No data for this date range"
      />
    </div>
  );
}
