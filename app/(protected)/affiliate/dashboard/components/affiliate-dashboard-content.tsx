'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import {
  CheckCircle2,
  TrendingDown,
  XCircle,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { getAffiliateDashboard, type AffiliateDashboardData } from '@/lib/services/affiliate/dashboard';
import {
  getAffiliateOnboardingStatus,
  type AffiliateOnboardingStatusData,
} from '@/lib/services/affiliate/onboarding';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { toast } from 'sonner';
import { DynamicApexChart } from '@/components/charts/dynamic-apex-chart';
import { AffiliateOnboardingCard } from './affiliate-onboarding-card';

export interface AffiliateDashboardContentProps {
  dateRange?: DateRange | undefined;
}

export function AffiliateDashboardContent({
  dateRange,
}: AffiliateDashboardContentProps = {}) {
  const [dashboardData, setDashboardData] = useState<AffiliateDashboardData | null>(null);
  const [onboardingStatus, setOnboardingStatus] =
    useState<AffiliateOnboardingStatusData | null>(null);
  const [onboardingStatusLoading, setOnboardingStatusLoading] = useState(true);
  const [loading, setLoading] = useState(true);

  const formatDateForAPI = (date: Date | undefined): string => {
    if (!date) return '';
    return format(date, 'yyyy-MM-dd');
  };

  const fetchDashboard = async (from?: string, to?: string) => {
    setLoading(true);
    try {
      const response = await getAffiliateDashboard(from && to ? { from, to } : undefined);
      handleApiResponse(response, {
        onSuccess: (res) => {
          setDashboardData(res?.success && res.data ? res.data : null);
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Failed to load dashboard data');
          setDashboardData(null);
        },
        silent: true,
      });
    } catch {
      toast.error('Unexpected error while loading dashboard data');
      setDashboardData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      setOnboardingStatusLoading(true);
      try {
        const res = await getAffiliateOnboardingStatus();
        handleApiResponse(res, {
          onSuccess: (data) => {
            setOnboardingStatus(data?.success && data.data ? data.data : null);
          },
          onError: () => setOnboardingStatus(null),
          silent: true,
        });
      } catch {
        setOnboardingStatus(null);
      } finally {
        setOnboardingStatusLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (dateRange?.from && dateRange?.to) {
      fetchDashboard(formatDateForAPI(dateRange.from), formatDateForAPI(dateRange.to));
    } else {
      fetchDashboard();
    }
  }, [dateRange]);

  const stats = useMemo(() => {
    const s = dashboardData?.transactionStatistics;
    if (!s) {
      return {
        successCount: 0,
        declineCount: 0,
        chargebackCount: 0,
        refundCount: 0,
        successPercentage: 0,
        declinePercentage: 0,
        chargebackPercentage: 0,
        refundPercentage: 0,
      };
    }
    return {
      successCount: s.successCount,
      declineCount: s.declineCount,
      chargebackCount: s.chargebackCount,
      refundCount: s.refundCount,
      successPercentage: s.successPercentage,
      declinePercentage: s.declinePercentage,
      chargebackPercentage: s.chargebackPercentage,
      refundPercentage: s.refundPercentage,
    };
  }, [dashboardData]);

  const transactionChartData = useMemo(() => {
    if (!dashboardData?.transactionStatistics) return null;
    const s = dashboardData.transactionStatistics;
    return {
      distribution: {
        series: [s.successCount, s.declineCount, s.chargebackCount, s.refundCount],
        labels: ['Success', 'Decline', 'Chargeback', 'Refund'],
      },
    };
  }, [dashboardData]);

  const transactionVolumeTrendData = useMemo(() => {
    const list = dashboardData?.connectorTransactionsSummary;
    if (!Array.isArray(list) || !list[0] || !('date' in list[0])) return null;

    const dateMap = new Map<string, { count: number; amount: number }>();
    list.forEach((item: Record<string, unknown>) => {
      const date = item.date as string | undefined;
      if (!date) return;
      const existing = dateMap.get(date) || { count: 0, amount: 0 };
      dateMap.set(date, {
        count: existing.count + (Number(item.transaction_count) || 0),
        amount: existing.amount + (Number(item.amount_in_usd) || 0),
      });
    });

    const dates = Array.from(dateMap.keys()).sort();
    return {
      dates,
      volumes: dates.map((d) => dateMap.get(d)!.amount),
      counts: dates.map((d) => dateMap.get(d)!.count),
    };
  }, [dashboardData]);

  const outcomeDonutOptions = useMemo(() => {
    if (!transactionChartData) return {};
    return {
      chart: { type: 'donut' as const, toolbar: { show: false }, fontFamily: 'inherit' },
      labels: transactionChartData.distribution.labels,
      colors: ['#7DD3FC', '#CBD5E1', '#FCD34D', '#BAE6FD'],
      legend: {
        show: true,
        position: 'bottom' as const,
        fontSize: '12px',
        markers: { size: 8 },
        itemMargin: { horizontal: 10, vertical: 4 },
      },
      dataLabels: { enabled: false },
      stroke: { width: 3, colors: ['#fff'] },
      plotOptions: {
        pie: {
          donut: {
            size: '72%',
            labels: {
              show: true,
              name: { show: true, fontSize: '12px', color: '#64748b', offsetY: -4 },
              value: {
                show: true,
                fontSize: '22px',
                fontWeight: 600,
                color: '#0f172a',
                formatter: (val: string) => Number(val).toLocaleString(),
              },
              total: {
                show: true,
                label: 'Total',
                fontSize: '12px',
                color: '#94a3b8',
                formatter: () =>
                  transactionChartData.distribution.series
                    .reduce((a, b) => a + b, 0)
                    .toLocaleString(),
              },
            },
          },
        },
      },
      tooltip: {
        enabled: true,
        y: { formatter: (val: number) => val.toLocaleString() },
        theme: 'light',
      },
    };
  }, [transactionChartData]);

  const successRadialOptions = useMemo(
    () => ({
      chart: { type: 'radialBar' as const, toolbar: { show: false }, fontFamily: 'inherit' },
      colors: ['#38BDF8'],
      plotOptions: {
        radialBar: {
          hollow: { size: '68%' },
          track: { background: '#E0F2FE', strokeWidth: '100%' },
          dataLabels: {
            name: { show: true, fontSize: '12px', color: '#64748b', offsetY: 18 },
            value: {
              show: true,
              fontSize: '28px',
              fontWeight: 600,
              color: '#0f172a',
              offsetY: -12,
              formatter: (val: number) => `${val.toFixed(1)}%`,
            },
          },
        },
      },
      labels: ['Success rate'],
      stroke: { lineCap: 'round' as const },
    }),
    [],
  );

  const volumeColumnOptions = useMemo(() => {
    if (!transactionVolumeTrendData) return {};
    return {
      chart: { type: 'bar' as const, toolbar: { show: false }, fontFamily: 'inherit' },
      plotOptions: { bar: { borderRadius: 8, columnWidth: '48%' } },
      dataLabels: { enabled: false },
      colors: ['#38BDF8'],
      fill: {
        type: 'gradient',
        gradient: {
          shade: 'light',
          type: 'vertical',
          shadeIntensity: 0.2,
          opacityFrom: 0.95,
          opacityTo: 0.55,
          stops: [0, 100],
        },
      },
      xaxis: {
        categories: transactionVolumeTrendData.dates,
        labels: { style: { fontSize: '11px', colors: '#94a3b8' }, rotate: -35 },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        labels: {
          style: { fontSize: '11px', colors: '#94a3b8' },
          formatter: (val: number) =>
            `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        },
      },
      grid: {
        borderColor: '#E2E8F0',
        strokeDashArray: 3,
        xaxis: { lines: { show: false } },
        yaxis: { lines: { show: true } },
      },
      tooltip: {
        theme: 'light',
        y: {
          formatter: (val: number, { dataPointIndex }: { dataPointIndex?: number }) => {
            const count = transactionVolumeTrendData.counts[dataPointIndex ?? 0] ?? 0;
            return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2 })} · ${count.toLocaleString()} txns`;
          },
        },
      },
      legend: { show: false },
    };
  }, [transactionVolumeTrendData]);

  const countAreaOptions = useMemo(() => {
    if (!transactionVolumeTrendData) return {};
    return {
      chart: { type: 'area' as const, toolbar: { show: false }, fontFamily: 'inherit' },
      stroke: { curve: 'smooth' as const, width: 2.5, colors: ['#0EA5E9'] },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.35,
          opacityTo: 0.05,
          stops: [0, 90, 100],
          colorStops: [
            { offset: 0, color: '#7DD3FC', opacity: 0.45 },
            { offset: 100, color: '#E0F2FE', opacity: 0.05 },
          ],
        },
      },
      dataLabels: { enabled: false },
      xaxis: {
        categories: transactionVolumeTrendData.dates,
        labels: { style: { fontSize: '11px', colors: '#94a3b8' }, rotate: -35 },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        labels: {
          style: { fontSize: '11px', colors: '#94a3b8' },
          formatter: (val: number) => val.toLocaleString(),
        },
      },
      grid: {
        borderColor: '#E2E8F0',
        strokeDashArray: 3,
        xaxis: { lines: { show: false } },
      },
      tooltip: {
        theme: 'light',
        y: { formatter: (val: number) => `${val.toLocaleString()} payments` },
      },
      legend: { show: false },
    };
  }, [transactionVolumeTrendData]);

  const kpiTiles = [
    {
      key: 'success',
      label: 'Success',
      count: stats.successCount,
      rate: stats.successPercentage,
      icon: CheckCircle2,
      wrap: 'bg-sky-50/80 border-sky-100',
      iconWrap: 'bg-white text-sky-500 shadow-sm shadow-sky-100',
      rateColor: 'text-sky-600',
    },
    {
      key: 'decline',
      label: 'Declined',
      count: stats.declineCount,
      rate: stats.declinePercentage,
      icon: TrendingDown,
      wrap: 'bg-slate-50/90 border-slate-100',
      iconWrap: 'bg-white text-slate-500 shadow-sm shadow-slate-100',
      rateColor: 'text-slate-600',
    },
    {
      key: 'chargeback',
      label: 'Chargebacks',
      count: stats.chargebackCount,
      rate: stats.chargebackPercentage,
      icon: XCircle,
      wrap: 'bg-amber-50/70 border-amber-100',
      iconWrap: 'bg-white text-amber-500 shadow-sm shadow-amber-100',
      rateColor: 'text-amber-600',
    },
    {
      key: 'refund',
      label: 'Refunds',
      count: stats.refundCount,
      rate: stats.refundPercentage,
      icon: RefreshCw,
      wrap: 'bg-cyan-50/70 border-cyan-100',
      iconWrap: 'bg-white text-cyan-500 shadow-sm shadow-cyan-100',
      rateColor: 'text-cyan-600',
    },
  ] as const;

  const chartCard =
    'rounded-2xl border border-sky-100 bg-white p-4 shadow-[0_8px_30px_-18px_rgba(14,165,233,0.35)] dark:border-sky-900/40 dark:bg-card';

  return (
    <Fragment>
      <div className="space-y-3">
        <AffiliateOnboardingCard
          statusData={onboardingStatus}
          loading={onboardingStatusLoading}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
        </div>
      ) : (
        <div className="mt-4 space-y-5 lg:mt-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {kpiTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <div key={tile.key} className={`rounded-2xl border p-4 ${tile.wrap}`}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-slate-500">
                      {tile.label}
                    </p>
                    <span
                      className={`inline-flex size-8 items-center justify-center rounded-xl ${tile.iconWrap}`}
                    >
                      <Icon className="size-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-800">
                    {tile.count.toLocaleString()}
                  </p>
                  <p className={`mt-1 text-xs font-medium ${tile.rateColor}`}>
                    {(tile.rate || 0).toFixed(1)}% of period
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className={chartCard}>
              <div className="mb-1 px-1">
                <p className="text-sm font-semibold text-slate-800">Approval health</p>
                <p className="text-sm text-slate-500">Success rate for partner payments</p>
              </div>
              <DynamicApexChart
                type="radialBar"
                series={[Number(stats.successPercentage.toFixed(1))]}
                options={successRadialOptions}
                height={280}
              />
            </div>

            <div className={chartCard}>
              <div className="mb-1 px-1">
                <p className="text-sm font-semibold text-slate-800">Outcome mix</p>
                <p className="text-sm text-slate-500">Share across payment statuses</p>
              </div>
              {transactionChartData ? (
                <DynamicApexChart
                  type="donut"
                  series={transactionChartData.distribution.series}
                  options={outcomeDonutOptions}
                  height={280}
                />
              ) : (
                <div className="py-16 text-center text-sm text-slate-500">No distribution data</div>
              )}
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-5">
            <div className={`${chartCard} xl:col-span-3`}>
              <div className="mb-2 px-1">
                <p className="text-sm font-semibold text-slate-800">Daily volume</p>
                <p className="text-sm text-slate-500">USD processed each day</p>
              </div>
              {transactionVolumeTrendData && transactionVolumeTrendData.dates.length > 0 ? (
                <DynamicApexChart
                  type="bar"
                  series={[{ name: 'Volume (USD)', data: transactionVolumeTrendData.volumes }]}
                  options={volumeColumnOptions}
                  height={280}
                />
              ) : (
                <div className="py-16 text-center text-sm text-slate-500">
                  No trend data for this range
                </div>
              )}
            </div>

            <div className={`${chartCard} xl:col-span-2`}>
              <div className="mb-2 px-1">
                <p className="text-sm font-semibold text-slate-800">Daily count</p>
                <p className="text-sm text-slate-500">Payments per day</p>
              </div>
              {transactionVolumeTrendData && transactionVolumeTrendData.dates.length > 0 ? (
                <DynamicApexChart
                  type="area"
                  series={[{ name: 'Count', data: transactionVolumeTrendData.counts }]}
                  options={countAreaOptions}
                  height={280}
                />
              ) : (
                <div className="py-16 text-center text-sm text-slate-500">
                  No count data for this range
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Fragment>
  );
}
