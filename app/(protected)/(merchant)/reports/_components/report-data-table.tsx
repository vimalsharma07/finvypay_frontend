'use client';

import { useMemo } from 'react';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTable, CardTitle } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { modernTableCardClasses } from '@/app/(protected)/components/table-comp';
import { cn } from '@/lib/utils';

export interface ReportDataTableProps {
  data: unknown;
  loading: boolean;
  title: string;
  emptyMessage?: string;
  /** Report slug for column label overrides */
  reportSlug?: string;
}

function isDateLike(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime()) && value.length >= 8;
}

function isAmountKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (lower.includes('count') || lower.includes('percentage') || lower.includes('percent')) {
    return false;
  }
  return (
    lower.includes('amount') ||
    lower.includes('price') ||
    lower.includes('rate') ||
    lower.includes('fee')
  );
}

function isNumericColumn(key: string): boolean {
  const lower = key.toLowerCase();
  return (
    lower.includes('count') ||
    lower.includes('amount') ||
    lower.includes('percent') ||
    lower.includes('percentage') ||
    lower.includes('rate') ||
    lower.includes('fee')
  );
}

/** Short labels for transaction-summary shaped responses */
const SUMMARY_LABELS: Record<string, string> = {
  currency: 'Currency',
  totaltransactioncount: 'Txns',
  totalsuccesscount: 'Success #',
  totalsuccessamount: 'Success Amt',
  totaldeclinecount: 'Decline #',
  totaldeclineamount: 'Decline Amt',
  totalchargebackcount: 'Chargeback #',
  totalchargebackamount: 'Chargeback Amt',
  totalrefundcount: 'Refund #',
  totalrefundamount: 'Refund Amt',
  totalsuspiciouscount: 'Suspicious #',
  totalsuspiciousamount: 'Suspicious Amt',
  successpercentage: 'Success %',
  declinepercentage: 'Decline %',
};

const SUMMARY_SLUGS = new Set(['transaction-summary', 'bin-wise-transaction']);

function getColumnLabel(key: string, reportSlug?: string): string {
  if (reportSlug && SUMMARY_SLUGS.has(reportSlug)) {
    const short = SUMMARY_LABELS[key.toLowerCase().replace(/_/g, '')];
    if (short) return short;
  }
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCellValue(
  value: unknown,
  key: string,
  row: Record<string, unknown>,
): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (isAmountKey(key)) {
      const currency =
        typeof row.currency === 'string' && row.currency.length === 3
          ? row.currency.toUpperCase()
          : 'USD';
      try {
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency,
          minimumFractionDigits: 2,
        }).format(value);
      } catch {
        return `${currency} ${value.toLocaleString()}`;
      }
    }
    if (key.toLowerCase().includes('percent')) {
      return `${value.toLocaleString()}%`;
    }
    return value.toLocaleString();
  }
  if (isDateLike(value)) {
    try {
      return format(new Date(value as string), 'MMM dd, yyyy');
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export function ReportDataTable({
  data,
  loading,
  title,
  emptyMessage = 'No data available for the selected date range',
  reportSlug,
}: ReportDataTableProps) {
  const { rows, columns } = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) {
      return { rows: [] as Record<string, unknown>[], columns: [] as string[] };
    }
    const first = data[0];
    if (typeof first !== 'object' || first === null) {
      return { rows: [] as Record<string, unknown>[], columns: [] as string[] };
    }
    return {
      rows: data as Record<string, unknown>[],
      columns: Object.keys(first as Record<string, unknown>),
    };
  }, [data]);

  if (loading) {
    return (
      <Card className="overflow-hidden rounded-2xl border-sky-100 shadow-sm dark:border-sky-900/40">
        <CardHeader className="border-b border-sky-100/80 bg-sky-50/40 py-3 dark:border-sky-900/40 dark:bg-sky-950/20">
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <div className="flex items-center justify-center py-14">
          <Loader2 className="h-6 w-6 animate-spin text-sky-500" />
        </div>
      </Card>
    );
  }

  if (rows.length === 0) {
    return (
      <Card className="overflow-hidden rounded-2xl border-sky-100 shadow-sm dark:border-sky-900/40">
        <CardHeader className="border-b border-sky-100/80 bg-sky-50/40 py-3 dark:border-sky-900/40 dark:bg-sky-950/20">
          <CardTitle className="text-base">{title}</CardTitle>
        </CardHeader>
        <div className="flex flex-col items-center justify-center gap-1 py-14 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">No rows yet</p>
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden rounded-2xl border-sky-100 shadow-sm dark:border-sky-900/40">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-sky-100/80 bg-sky-50/40 py-3 dark:border-sky-900/40 dark:bg-sky-950/20">
        <CardTitle className="text-base">{title}</CardTitle>
        <span className="rounded-lg bg-white/80 px-2 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800">
          {rows.length} {rows.length === 1 ? 'row' : 'rows'}
        </span>
      </CardHeader>
      <CardTable className={modernTableCardClasses.table}>
        <ScrollArea className="w-full">
          <table className="w-full border-collapse text-sm text-foreground">
            <TableHeader>
              <TableRow className="border-b bg-sky-50/50 hover:bg-transparent dark:bg-sky-950/20">
                {columns.map((col) => (
                  <TableHead
                    key={col}
                    className={cn(
                      'whitespace-nowrap px-4 py-3 font-medium text-foreground',
                      isNumericColumn(col) ? 'text-right' : 'text-left',
                    )}
                  >
                    {getColumnLabel(col, reportSlug)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow
                  key={index}
                  className={index % 2 === 1 ? 'bg-sky-50/30 dark:bg-sky-950/10' : undefined}
                >
                  {columns.map((col) => (
                    <TableCell
                      key={col}
                      className={cn(
                        'px-4 py-3',
                        isNumericColumn(col) ? 'text-right tabular-nums' : 'text-left',
                      )}
                    >
                      {formatCellValue(row[col], col, row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </CardTable>
    </Card>
  );
}
