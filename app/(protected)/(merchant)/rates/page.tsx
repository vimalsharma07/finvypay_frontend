'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Badge } from '@/components/ui/badge';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { getMerchantRates, MerchantRates } from '@/lib/services/user/merchant-rates';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

/** Frontend display labels only */
const STATUS_LABEL: Record<string, string> = {
  approved: 'Active',
  pending: 'Awaiting',
  rejected: 'Declined',
};

type RateRow = { label: string; value: string };

function statusTone(status?: string | null) {
  const key = (status || '').toLowerCase();
  if (key.includes('approved')) {
    return 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300';
  }
  if (key.includes('pending')) {
    return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400';
  }
  if (key.includes('reject')) {
    return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300';
  }
  return 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300';
}

function RateList({ title, rows }: { title: string; rows: RateRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-card">
      <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</p>
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="text-slate-500">{row.label}</span>
            <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">
              {row.value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function UserRatesPage() {
  const [rates, setRates] = useState<MerchantRates | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRates = async () => {
      setLoading(true);
      try {
        const response = await getMerchantRates();
        handleApiResponse(response, {
          onSuccess: (data) => {
            if (data?.success && data.data?.merchantRates) {
              setRates(data.data.merchantRates);
            } else {
              setRates(null);
              toast.error('No rates found for your account');
            }
          },
          onError: (message) => {
            toast.error(message || 'Failed to load rates');
          },
          silent: true,
        });
      } catch (error) {
        console.error('Merchant rates fetch error:', error);
        toast.error('An unexpected error occurred while fetching rates');
      } finally {
        setLoading(false);
      }
    };

    fetchRates();
  }, []);

  const pricingRows = useMemo<RateRow[]>(() => {
    if (!rates) return [];
    return [
      { label: 'Base MDR', value: `${rates.defaultMdr}%` },
      { label: 'Visa MDR', value: `${rates.visaMdr}%` },
      { label: 'Mastercard MDR', value: `${rates.masterMdr}%` },
      { label: 'Rolling reserve', value: `${rates.rollingReserve}%` },
      { label: 'Setup charge', value: String(rates.setupFee) },
    ];
  }, [rates]);

  const feeRows = useMemo<RateRow[]>(() => {
    if (!rates) return [];
    return [
      { label: 'Cleared txn fee', value: String(rates.successTransactionFee) },
      { label: 'Declined txn fee', value: String(rates.declinedTransactionFee) },
      { label: 'Chargeback fee', value: String(rates.chargebackFee) },
      { label: 'Flagged fee', value: String(rates.flaggedFee) },
      { label: 'Refund fee', value: String(rates.refundFee) },
    ];
  }, [rates]);

  const statusKey = (rates?.status || '').toLowerCase();
  const statusLabel =
    STATUS_LABEL[statusKey] ||
    (rates?.status
      ? rates.status.charAt(0).toUpperCase() + rates.status.slice(1)
      : 'Unknown');

  return (
    <Fragment>
      <Container>
        <div className="mb-1 flex flex-col gap-3 border-b border-sky-100/80 pb-4 pt-1 sm:flex-row sm:items-end sm:justify-between dark:border-sky-900/40">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600/80 dark:text-sky-300/80">
              Pricing
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
              Rates
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              MDR, reserves, and per-transaction fees on your account.
            </p>
          </div>
          {rates && (
            <Badge
              variant="outline"
              className={cn(
                'rounded-md border px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide shadow-none',
                statusTone(rates.status),
              )}
            >
              {statusLabel}
            </Badge>
          )}
        </div>
      </Container>

      <Container className="pt-4">
        <div className="mb-4 rounded-xl border border-sky-100 bg-sky-50/50 px-4 py-3 text-sm text-slate-600 dark:border-sky-900/40 dark:bg-sky-950/20 dark:text-slate-300">
          View-only schedule assigned to your merchant profile.
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-500 dark:border-slate-800 dark:bg-card">
            <Loader2 className="size-4 animate-spin text-sky-500" />
            Loading rates...
          </div>
        ) : !rates ? (
          <div className="rounded-xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-card">
            No rates available.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <RateList title="Processing" rows={pricingRows} />
            <RateList title="Event fees" rows={feeRows} />
          </div>
        )}
      </Container>
    </Fragment>
  );
}
