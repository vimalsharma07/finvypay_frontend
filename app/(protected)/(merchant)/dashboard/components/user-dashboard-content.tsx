'use client';

import { Fragment, useEffect, useState, useMemo } from 'react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import {
  TrendingDown,
  CreditCard,
  CheckCircle2,
  Shield,
  Ticket,
  XCircle,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { getOnboardingStatus, OnboardingData } from '@/lib/services/user/onboarding';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { OnboardingCard } from './onboarding-card';
import { TwoFaBanner } from './two-fa-banner';
import { useAuth } from '@/hooks/use-auth';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getMerchantRates, updateMerchantRatesStatus, MerchantRates } from '@/lib/services/user/merchant-rates';
import { getMerchantDashboard, type MerchantDashboardData } from '@/lib/services/user/dashboard';
import { toast } from 'sonner';
import { DynamicApexChart } from '@/components/charts/dynamic-apex-chart';

export interface UserDashboardContentProps {
  dateRange?: DateRange | undefined;
}

/**
 * User Dashboard Content Component
 *
 * Displays user-specific dashboard widgets and statistics
 */
export function UserDashboardContent({ dateRange: dateRangeProp }: UserDashboardContentProps = {}) {
  const { user } = useAuth();
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);
  const [onboardingLoading, setOnboardingLoading] = useState(true);
  const [merchantRates, setMerchantRates] = useState<MerchantRates | null>(null);
  const [ratesLoading, setRatesLoading] = useState(true);
  const [actioningRate, setActioningRate] = useState(false);
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [showTwoFaBanner, setShowTwoFaBanner] = useState(false);
  const [dashboardData, setDashboardData] = useState<MerchantDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [internalDateRange] = useState<DateRange | undefined>(() => {
    const today = new Date();
    return { from: startOfMonth(today), to: endOfMonth(today) };
  });
  const dateRange = dateRangeProp ?? internalDateRange;

  // Get full user data from localStorage (includes isTwoFaEnabled)
  // Zustand store only has id, email, role, so we need to check localStorage directly
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          setShowTwoFaBanner(userData && userData.isTwoFaEnabled === false);
        }
      } catch (error) {
        console.error('Failed to read user data from localStorage:', error);
      }
    }
  }, []);

  // Fetch onboarding status
  useEffect(() => {
    const fetchOnboarding = async () => {
      setOnboardingLoading(true);
      try {
        const response = await getOnboardingStatus();
        handleApiResponse(response, {
          onSuccess: (data) => {
            if (data && data.success && data.data) {
              setOnboardingData(data.data);
            }
          },
          onError: (errorMessage) => {
            console.error('Failed to fetch onboarding status:', errorMessage);
          },
        });
      } catch (error) {
        console.error('Onboarding fetch error:', error);
      } finally {
        setOnboardingLoading(false);
      }
    };

    fetchOnboarding();
  }, []);

  useEffect(() => {
    const fetchRates = async () => {
      setRatesLoading(true);
      try {
        const response = await getMerchantRates();
        handleApiResponse(response, {
          onSuccess: (data) => {
            if (data?.success && data.data?.merchantRates) {
              setMerchantRates(data.data.merchantRates);
              if (data.data.merchantRates.status === 'pending') {
                setShowRatesModal(true);
              }
            } else {
              setMerchantRates(null);
            }
          },
          onError: (message) => {
            console.error('Failed to fetch merchant rates:', message);
          },
          silent: true,
        });
      } catch (error) {
        console.error('Merchant rates fetch error:', error);
      } finally {
        setRatesLoading(false);
      }
    };

    fetchRates();
  }, []);

  const handleRatesStatusChange = async (status: 'approved' | 'rejected') => {
    if (!merchantRates) return;
    setActioningRate(true);
    try {
      const response = await updateMerchantRatesStatus({ status });
      handleApiResponse(response, {
        onSuccess: (data) => {
          toast.success(data?.message || `Rates ${status}`);
          setShowRatesModal(false);
          setMerchantRates((prev) => (prev ? { ...prev, status } : prev));
        },
        onError: (message) => {
          toast.error(message || `Failed to update rates status to ${status}`);
        },
        silent: true,
      });
    } catch (error) {
      console.error('Update rates status error:', error);
      toast.error('Unexpected error while updating rates status');
    } finally {
      setActioningRate(false);
    }
  };

  // Format date for API (YYYY-MM-DD)
  const formatDateForAPI = (date: Date | undefined): string => {
    if (!date) return '';
    return format(date, 'yyyy-MM-dd');
  };

  // Fetch dashboard data
  const fetchDashboard = async (from: string, to: string) => {
    setDashboardLoading(true);
    try {
      const response = await getMerchantDashboard(from, to);
      handleApiResponse(response, {
        onSuccess: (res) => {
          if (res?.success && res.data) {
            setDashboardData(res.data);
          } else {
            setDashboardData(null);
          }
        },
        onError: (errorMessage) => {
          console.error('Failed to fetch dashboard:', errorMessage);
          toast.error(errorMessage || 'Failed to load dashboard data');
          setDashboardData(null);
        },
        silent: true,
      });
    } catch (error) {
      console.error('Dashboard fetch error:', error);
      toast.error('Unexpected error while loading dashboard data');
      setDashboardData(null);
    } finally {
      setDashboardLoading(false);
    }
  };

  // Initial fetch and when date range changes
  useEffect(() => {
    if (dateRange?.from && dateRange?.to) {
      const startDate = formatDateForAPI(dateRange.from);
      const endDate = formatDateForAPI(dateRange.to);
      fetchDashboard(startDate, endDate);
    }
  }, [dateRange]);

  // Use API data or fallback to defaults
  const stats = useMemo(() => {
    if (!dashboardData?.transactionStatistics) {
      return {
        successfulTransactions: 0,
        declineCount: 0,
        chargebackCount: 0,
        refundCount: 0,
        successPercentage: 0,
        declinePercentage: 0,
        chargebackPercentage: 0,
        refundPercentage: 0,
        // Placeholder values for stats not in API
        totalCards: 0,
        activeRisks: 0,
        openTickets: 0,
      };
    }
    return {
      successfulTransactions: dashboardData.transactionStatistics.successCount,
      declineCount: dashboardData.transactionStatistics.declineCount,
      chargebackCount: dashboardData.transactionStatistics.chargebackCount,
      refundCount: dashboardData.transactionStatistics.refundCount,
      successPercentage: dashboardData.transactionStatistics.successPercentage,
      declinePercentage: dashboardData.transactionStatistics.declinePercentage,
      chargebackPercentage: dashboardData.transactionStatistics.chargebackPercentage,
      refundPercentage: dashboardData.transactionStatistics.refundPercentage,
      // Placeholder values for stats not in API (can be fetched from other endpoints later)
      totalCards: 0,
      activeRisks: 0,
      openTickets: 0,
    };
  }, [dashboardData]);

  // Chart data for transaction statistics
  const transactionChartData = useMemo(() => {
    if (!dashboardData?.transactionStatistics) return null;

    const stats = dashboardData.transactionStatistics;
    return {
      distribution: {
        series: [
          stats.successCount,
          stats.declineCount,
          stats.chargebackCount,
          stats.refundCount,
        ],
        labels: ['Success', 'Decline', 'Chargeback', 'Refund'],
      },
    };
  }, [dashboardData]);

  // Transaction volume trend over time (from connectorTransactionsSummary grouped by date)
  const transactionVolumeTrendData = useMemo(() => {
    if (!dashboardData?.connectorTransactionsSummary || !Array.isArray(dashboardData.connectorTransactionsSummary)) return null;
    
    // Check if data is grouped by date (has 'date' field)
    const firstItem = dashboardData.connectorTransactionsSummary[0];
    if (!firstItem || !('date' in firstItem)) return null;

    // Group by date and sum amounts
    const dateMap = new Map<string, { count: number; amount: number }>();
    
    dashboardData.connectorTransactionsSummary.forEach((item: any) => {
      const date = item.date;
      if (date) {
        const existing = dateMap.get(date) || { count: 0, amount: 0 };
        dateMap.set(date, {
          count: existing.count + (item.transaction_count || 0),
          amount: existing.amount + (item.amount_in_usd || 0),
        });
      }
    });

    const sortedDates = Array.from(dateMap.keys()).sort();
    
    return {
      dates: sortedDates,
      volumes: sortedDates.map(date => dateMap.get(date)!.amount),
      counts: sortedDates.map(date => dateMap.get(date)!.count),
    };
  }, [dashboardData]);

  // Soft donut — outcome mix
  const outcomeDonutOptions = useMemo(() => {
    if (!transactionChartData) return {};

    return {
      chart: {
        type: 'donut' as const,
        toolbar: { show: false },
        fontFamily: 'inherit',
      },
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
              name: {
                show: true,
                fontSize: '12px',
                color: '#64748b',
                offsetY: -4,
              },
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
                    .reduce((a: number, b: number) => a + b, 0)
                    .toLocaleString(),
              },
            },
          },
        },
      },
      tooltip: {
        enabled: true,
        y: {
          formatter: (val: number) => val.toLocaleString(),
        },
        theme: 'light',
      },
    };
  }, [transactionChartData]);

  // Soft radial — success health
  const successRadialOptions = useMemo(() => {
    return {
      chart: {
        type: 'radialBar' as const,
        toolbar: { show: false },
        fontFamily: 'inherit',
      },
      colors: ['#38BDF8'],
      plotOptions: {
        radialBar: {
          hollow: { size: '68%' },
          track: {
            background: '#E0F2FE',
            strokeWidth: '100%',
          },
          dataLabels: {
            name: {
              show: true,
              fontSize: '12px',
              color: '#64748b',
              offsetY: 18,
            },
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
    };
  }, []);

  // Soft columns — daily volume
  const volumeColumnOptions = useMemo(() => {
    if (!transactionVolumeTrendData) return {};

    return {
      chart: {
        type: 'bar' as const,
        toolbar: { show: false },
        fontFamily: 'inherit',
      },
      plotOptions: {
        bar: {
          borderRadius: 8,
          columnWidth: '48%',
          distributed: false,
        },
      },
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
        labels: {
          style: { fontSize: '11px', colors: '#94a3b8' },
          rotate: -35,
          rotateAlways: false,
        },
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
        padding: { top: 0, right: 8, bottom: 0, left: 4 },
      },
      tooltip: {
        theme: 'light',
        y: {
          formatter: (val: number, { dataPointIndex }: any) => {
            const count = transactionVolumeTrendData.counts[dataPointIndex] ?? 0;
            return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2 })} · ${count.toLocaleString()} txns`;
          },
        },
      },
      legend: { show: false },
    };
  }, [transactionVolumeTrendData]);

  // Soft area — daily payment count
  const countAreaOptions = useMemo(() => {
    if (!transactionVolumeTrendData) return {};

    return {
      chart: {
        type: 'area' as const,
        toolbar: { show: false },
        fontFamily: 'inherit',
        sparkline: { enabled: false },
      },
      stroke: {
        curve: 'smooth' as const,
        width: 2.5,
        colors: ['#0EA5E9'],
      },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.35,
          opacityTo: 0.05,
          stops: [0, 90, 100],
          colorStops: [
            { offset: 0, color: '#7DD3FC', opacity: 0.45 },
            { offset: 100, color: '#F0F9FF', opacity: 0.05 },
          ],
        },
      },
      colors: ['#0EA5E9'],
      dataLabels: { enabled: false },
      markers: { size: 0, hover: { size: 5 } },
      xaxis: {
        categories: transactionVolumeTrendData.dates,
        labels: {
          style: { fontSize: '11px', colors: '#94a3b8' },
          rotate: -35,
          rotateAlways: false,
        },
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
        padding: { top: 8, right: 8, bottom: 0, left: 4 },
      },
      tooltip: {
        theme: 'light',
        y: { formatter: (val: number) => `${val.toLocaleString()} payments` },
      },
    };
  }, [transactionVolumeTrendData]);

  // Check if onboarding should be shown
  // Show if profileStep is 0 (start onboarding) or > 0 (resume onboarding)
  // Hide if onboarding is completed (profileStep >= 4 and kycStatus === 'approved')
  const profileStep = onboardingData?.user?.profileStep ?? 0;
  const kycStatus = onboardingData?.user?.kycStatus;
  const isCompleted = profileStep >= 4 && kycStatus === 'approved';
  const showOnboarding = !isCompleted && onboardingData !== null;

  const kpiTiles = [
    {
      key: 'success',
      label: 'Approved',
      count: stats.successfulTransactions,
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

  return (
    <Fragment>
      <Dialog open={showRatesModal} onOpenChange={() => {}}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Merchant Rates Pending Approval</DialogTitle>
            <DialogDescription>
              Please review and approve or reject the rates to continue.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            {merchantRates ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Default MDR</span>
                  <span className="font-medium">{merchantRates.defaultMdr}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Visa MDR</span>
                  <span className="font-medium">{merchantRates.visaMdr}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Master MDR</span>
                  <span className="font-medium">{merchantRates.masterMdr}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rolling Reserve</span>
                  <span className="font-medium">{merchantRates.rollingReserve}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Success Tx Fee</span>
                  <span className="font-medium">{merchantRates.successTransactionFee}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Declined Tx Fee</span>
                  <span className="font-medium">{merchantRates.declinedTransactionFee}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Chargeback Fee</span>
                  <span className="font-medium">{merchantRates.chargebackFee}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Flagged Fee</span>
                  <span className="font-medium">{merchantRates.flaggedFee}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Setup Fee</span>
                  <span className="font-medium">{merchantRates.setupFee}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Refund Fee</span>
                  <span className="font-medium">{merchantRates.refundFee}</span>
                </div>
              </>
            ) : (
              <div className="text-muted-foreground">No rate data available.</div>
            )}
          </div>
          <DialogFooter className="flex justify-end gap-2">
            <Button
              variant="destructive"
              onClick={() => handleRatesStatusChange('rejected')}
              disabled={actioningRate || ratesLoading}
            >
              {actioningRate ? 'Rejecting...' : 'Reject'}
            </Button>
            <Button
              variant="primary"
              onClick={() => handleRatesStatusChange('approved')}
              disabled={actioningRate || ratesLoading}
            >
              {actioningRate ? 'Approving...' : 'Approve'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="space-y-3">
        {showTwoFaBanner && <TwoFaBanner show={true} />}
        {showOnboarding && (
          <OnboardingCard onboardingData={onboardingData} loading={onboardingLoading} />
        )}
      </div>

      {dashboardLoading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
        </div>
      ) : (
        <div className="mt-4 space-y-5 lg:mt-5">
          {/* Soft KPI tiles */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {kpiTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <div
                  key={tile.key}
                  className={`rounded-2xl border p-4 ${tile.wrap}`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-slate-500">
                      {tile.label}
                    </p>
                    <span className={`inline-flex size-8 items-center justify-center rounded-xl ${tile.iconWrap}`}>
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

          {/* New chart set: radial + donut */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-[0_8px_30px_-18px_rgba(14,165,233,0.35)] dark:border-sky-900/40 dark:bg-card">
              <div className="mb-1 px-1">
                <p className="text-sm font-semibold text-slate-800">Approval health</p>
                <p className="text-sm text-slate-500">Success rate for this range</p>
              </div>
              <DynamicApexChart
                type="radialBar"
                series={[Number(stats.successPercentage.toFixed(1))]}
                options={successRadialOptions}
                height={280}
              />
            </div>

            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-[0_8px_30px_-18px_rgba(14,165,233,0.35)] dark:border-sky-900/40 dark:bg-card">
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

          {/* Volume columns + count area */}
          <div className="grid gap-4 xl:grid-cols-5">
            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-[0_8px_30px_-18px_rgba(14,165,233,0.28)] xl:col-span-3 dark:border-sky-900/40 dark:bg-card">
              <div className="mb-2 px-1">
                <p className="text-sm font-semibold text-slate-800">Daily volume</p>
                <p className="text-sm text-slate-500">USD processed each day</p>
              </div>
              {transactionVolumeTrendData && transactionVolumeTrendData.dates.length > 0 ? (
                <DynamicApexChart
                  type="bar"
                  series={[{ name: 'Volume (USD)', data: transactionVolumeTrendData.volumes }]}
                  options={volumeColumnOptions}
                  height={290}
                />
              ) : (
                <div className="py-16 text-center text-sm text-slate-500">
                  No volume data for this date range
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-sky-100 bg-white p-4 shadow-[0_8px_30px_-18px_rgba(14,165,233,0.28)] xl:col-span-2 dark:border-sky-900/40 dark:bg-card">
              <div className="mb-2 px-1">
                <p className="text-sm font-semibold text-slate-800">Payment count</p>
                <p className="text-sm text-slate-500">Transactions per day</p>
              </div>
              {transactionVolumeTrendData && transactionVolumeTrendData.dates.length > 0 ? (
                <DynamicApexChart
                  type="area"
                  series={[{ name: 'Payments', data: transactionVolumeTrendData.counts }]}
                  options={countAreaOptions}
                  height={290}
                />
              ) : (
                <div className="py-16 text-center text-sm text-slate-500">
                  No count data for this date range
                </div>
              )}
            </div>
          </div>

          {/* Soft workspace chips */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-sky-50/50 px-4 py-3.5 dark:border-sky-900/40 dark:bg-sky-950/20">
              <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white text-sky-500 shadow-sm">
                <CreditCard className="size-4" />
              </span>
              <div>
                <p className="text-xs text-slate-500">Safe cards</p>
                <p className="text-lg font-semibold tabular-nums text-slate-800">{stats.totalCards}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-amber-100 bg-amber-50/40 px-4 py-3.5 dark:border-amber-900/40 dark:bg-amber-950/20">
              <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white text-amber-500 shadow-sm">
                <Shield className="size-4" />
              </span>
              <div>
                <p className="text-xs text-slate-500">Risk rules</p>
                <p className="text-lg font-semibold tabular-nums text-slate-800">{stats.activeRisks}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-cyan-100 bg-cyan-50/40 px-4 py-3.5 dark:border-cyan-900/40 dark:bg-cyan-950/20">
              <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white text-cyan-500 shadow-sm">
                <Ticket className="size-4" />
              </span>
              <div>
                <p className="text-xs text-slate-500">Open cases</p>
                <p className="text-lg font-semibold tabular-nums text-slate-800">{stats.openTickets}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Fragment>
  );
}

