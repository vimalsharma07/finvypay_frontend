'use client';

import { Fragment, useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { Filter } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { PageSkeleton } from '@/components/ui/skeletons';
import { ExportTransactionsDialog } from '@/app/(protected)/admin/transactions/shared/export-transactions-dialog';
import { exportProductionTransactions } from '@/lib/services/user/transaction';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { toast } from 'sonner';

const TransactionsPageContent = dynamic(
  () => import('./transactions-content').then((mod) => ({ default: mod.TransactionsPageContent })),
  {
    loading: () => <PageSkeleton />,
    ssr: false,
  }
);

export default function TransactionsPage() {
  const [filterOpen, setFilterOpen] = useState(false);

  const handleExportTransactions = useCallback(
    async ({ startDate, endDate }: { startDate: string; endDate: string }) => {
      const response = await exportProductionTransactions({ startDate, endDate });
      handleApiResponse(response, {
        onSuccess: (data) => {
          if (data?.success && data.url) {
            if (typeof window !== 'undefined') {
              window.open(data.url, '_blank', 'noopener,noreferrer');
            }
          } else {
            toast.error(data?.message || 'Export URL not available');
          }
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Failed to export transactions');
        },
      });
    },
    []
  );

  return (
    <Fragment>
      <Container>
        <div className="mb-1 flex flex-col gap-3 border-b border-sky-100/80 pb-4 pt-1 sm:flex-row sm:items-end sm:justify-between dark:border-sky-900/40">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600/80 dark:text-sky-300/80">
              Payments
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
              Transactions
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Review production payments, filter results, and export history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ExportTransactionsDialog onExport={handleExportTransactions} />
            <Button
              variant="outline"
              size="sm"
              className="gap-2 rounded-lg border-sky-200 bg-white hover:border-sky-300 hover:bg-sky-50 dark:border-sky-800 dark:hover:bg-sky-950/40"
              onClick={() => setFilterOpen(true)}
            >
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>
      </Container>
      <TransactionsPageContent filterOpen={filterOpen} setFilterOpen={setFilterOpen} />
    </Fragment>
  );
}
