/**
 * Affiliate transaction columns — aligned with merchant Live Activity UI
 */

import { ColumnDef } from '@tanstack/react-table';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { Badge } from '@/components/ui/badge';
import type { AffiliateTransaction } from '@/lib/services/affiliate/transactions';
import {
  formatTransactionDate,
  formatTransactionAmount,
  getTransactionStatusOverride,
  TRANSACTION_RESULT_LABELS,
} from '@/app/(protected)/(merchant)/transactions/shared/utils';
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Copy,
  Check,
  Ban,
  RotateCcw,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

function countryName(code: string) {
  const c = code?.trim().toUpperCase();
  if (!c || c.length !== 2) return null;
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(c) ?? null;
  } catch {
    return null;
  }
}

function flagEmoji(code: string) {
  if (!code || code.length !== 2) return '🌐';
  return String.fromCodePoint(
    ...code
      .toUpperCase()
      .split('')
      .map((ch) => 127397 + ch.charCodeAt(0)),
  );
}

function TransactionIdCell({ transactionId }: { transactionId: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(transactionId);
      setCopied(true);
      toast.success('Reference copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  };

  return (
    <div className="group flex max-w-full items-center gap-1">
      <span className="min-w-0 truncate font-mono text-[12px] font-medium text-sky-600 dark:text-sky-400">
        {transactionId}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex shrink-0 rounded p-0.5 text-slate-400 opacity-70 transition-colors hover:text-slate-600 sm:opacity-0 sm:group-hover:opacity-100"
        aria-label="Copy reference"
        title="Copy reference"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-sky-500" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

export function getAffiliateTransactionColumns(): ColumnDef<AffiliateTransaction>[] {
  return [
    {
      id: 'user',
      accessorFn: (row) => row.user?.name ?? `${row.firstName} ${row.lastName}`.trim(),
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title="Merchant / Customer" />
      ),
      cell: ({ row }) => {
        const t = row.original;
        const name = t.user?.name ?? `${t.firstName} ${t.lastName}`.trim();
        const email = t.user?.email ?? t.email;
        const initials = `${t.firstName?.[0] || ''}${t.lastName?.[0] || ''}`.toUpperCase();
        return (
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-[11px] font-semibold text-sky-600 ring-1 ring-sky-100 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-900/50">
              {(initials || name.slice(0, 2)).toUpperCase() || '—'}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                {name || '—'}
              </div>
              {email && <div className="truncate text-[11px] text-slate-500">{email}</div>}
            </div>
          </div>
        );
      },
      size: 220,
      minSize: 180,
    },
    {
      id: 'transactionId',
      accessorKey: 'transactionId',
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title="Reference ID" />
      ),
      cell: ({ row }) => (
        <TransactionIdCell transactionId={row.original.transactionId} />
      ),
      size: 180,
      minSize: 150,
    },
    {
      id: 'orderId',
      accessorKey: 'orderId',
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title="Order" />
      ),
      cell: ({ row }) => (
        <span className="block max-w-[140px] truncate font-mono text-xs text-slate-500">
          {row.original.orderId || '—'}
        </span>
      ),
      size: 160,
      minSize: 120,
    },
    {
      id: 'country',
      accessorKey: 'country',
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title="Region" />
      ),
      cell: ({ row }) => {
        const code = (row.original.country ?? '').trim().toUpperCase();
        if (!code) return <span className="text-slate-400">—</span>;
        const name = countryName(code);
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                tabIndex={0}
                className="inline-flex cursor-default items-center gap-1 rounded-md border border-slate-200 bg-slate-50/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300"
              >
                <span aria-hidden>{flagEmoji(code)}</span>
                <span className="font-mono tracking-tight">{code}</span>
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">{name || code}</TooltipContent>
          </Tooltip>
        );
      },
      size: 96,
      minSize: 80,
    },
    {
      id: 'amountInUsd',
      accessorKey: 'amountInUsd',
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title="Amount" />
      ),
      cell: ({ row }) => {
        const status = row.original.status;
        const tone =
          status === 1
            ? 'text-sky-700 dark:text-sky-400'
            : status === 2 || status === 3
              ? 'text-slate-700 dark:text-slate-300'
              : status === 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-800 dark:text-slate-100';
        return (
          <div className={cn('text-sm font-semibold tabular-nums', tone)}>
            {formatTransactionAmount(row.original.amountInUsd)}
          </div>
        );
      },
      size: 120,
      minSize: 100,
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title="Result" />
      ),
      cell: ({ row }) => {
        const status = row.original.status;
        const message = row.original.message?.trim();
        const tip = message && message.length > 0 ? message : 'No message available';

        const map = {
          0: {
            label: TRANSACTION_RESULT_LABELS[0],
            icon: Clock,
            className:
              'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400',
          },
          1: {
            label: TRANSACTION_RESULT_LABELS[1],
            icon: CheckCircle2,
            className:
              'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300',
          },
          2: {
            label: TRANSACTION_RESULT_LABELS[2],
            icon: XCircle,
            className:
              'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300',
          },
          3: {
            label: TRANSACTION_RESULT_LABELS[3],
            icon: XCircle,
            className:
              'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
          },
          4: {
            label: TRANSACTION_RESULT_LABELS[4],
            icon: AlertCircle,
            className:
              'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
          },
          5: {
            label: TRANSACTION_RESULT_LABELS[5],
            icon: AlertCircle,
            className:
              'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
          },
        } as const;

        const override = getTransactionStatusOverride(row.original);
        const config =
          override === 'chargeback'
            ? {
                label: 'Chargeback',
                icon: Ban,
                className:
                  'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/30 dark:text-orange-300',
              }
            : override === 'refund'
              ? {
                  label: 'Refunded',
                  icon: RotateCcw,
                  className:
                    'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-300',
                }
              : map[status as keyof typeof map] || {
                  label: `Status ${status}`,
                  icon: AlertCircle,
                  className: 'border-slate-200 bg-slate-50 text-slate-600',
                };

        const Icon = config.icon;

        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex cursor-help">
                <Badge
                  variant="outline"
                  size="sm"
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium shadow-none',
                    config.className,
                  )}
                >
                  <Icon className="h-3 w-3" />
                  <span>{config.label}</span>
                </Badge>
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-[360px] break-words">{tip}</TooltipContent>
          </Tooltip>
        );
      },
      size: 120,
      minSize: 100,
    },
    {
      id: 'transactionDate',
      accessorKey: 'transactionDate',
      header: ({ column }) => (
        <DataGridColumnHeader column={column} title="When" />
      ),
      cell: ({ row }) => {
        const formatted = formatTransactionDate(row.original.transactionDate);
        return (
          <div className="text-xs text-slate-500" title={formatted}>
            {formatted}
          </div>
        );
      },
      size: 180,
      minSize: 160,
    },
  ];
}
