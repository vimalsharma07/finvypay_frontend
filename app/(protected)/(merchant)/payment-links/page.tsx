'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import {
  TableComp,
  TableHeader,
  type TableAction,
} from '../../components/table-comp';
import { Badge } from '@/components/ui/badge';
import { ConfirmComp } from '../../components/confirm-comp';
import { toast } from 'sonner';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import {
  getUserPaymentLinks,
  deleteUserPaymentLink,
  PaymentLink,
  PaymentLinksListResponse,
} from '@/lib/services/user/payment-links';
import { useCursorPagination } from '@/lib/hooks/use-cursor-pagination';
import type { CursorPaginationMeta } from '@/lib/types/pagination';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PaymentTemplatesTabContent } from './components/payment-templates-tab-content';
import { cn } from '@/lib/utils';

/** Frontend display labels only — API status values stay the same */
const LINK_STATE_LABEL: Record<string, string> = {
  active: 'Live',
  inactive: 'Paused',
  expired: 'Ended',
};

export default function PaymentLinksPage() {
  const [activeTab, setActiveTab] = useState('payment-template');
  const [loading, setLoading] = useState(true);
  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>([]);
  const [meta, setMeta] = useState<CursorPaginationMeta | null>(null);
  const [limit, setLimit] = useState(20);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [paymentLinkToDelete, setPaymentLinkToDelete] = useState<PaymentLink | null>(null);

  const { requestCursor, reset: resetCursor, goNext, goPrev, canGoPrev } =
    useCursorPagination();

  const fetchPaymentLinks = useCallback(
    async (cursor: string | undefined, pageLimit: number) => {
      setLoading(true);
      try {
        const response = await getUserPaymentLinks({
          ...(cursor ? { cursor } : {}),
          limit: pageLimit,
        });

        handleApiResponse<PaymentLinksListResponse>(response, {
          onSuccess: (data) => {
            if (!data?.success) return;
            const list = Array.isArray(data.data) ? data.data : [];
            setPaymentLinks(list as PaymentLink[]);
            setMeta(data.meta ?? null);
          },
          onError: (errorMessage) => {
            toast.error(errorMessage || 'Failed to load payment links');
          },
        });
      } catch {
        toast.error('An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchPaymentLinks(requestCursor, limit);
  }, [requestCursor, limit, fetchPaymentLinks]);

  const handlePageSizeChange = (newPageSize: number) => {
    setLimit(newPageSize);
    resetCursor();
  };

  const handleCursorNext = useCallback(() => {
    if (meta?.nextCursor) goNext(meta.nextCursor);
  }, [meta?.nextCursor, goNext]);

  const handleCursorPrev = useCallback(() => {
    goPrev();
  }, [goPrev]);

  const headers: TableHeader<PaymentLink>[] = useMemo(
    () => [
      { key: 'name', label: 'Title', sortable: false },
      { key: 'link', label: 'Share Link', sortable: false },
      { key: 'amount', label: 'Value', sortable: false },
      { key: 'currency', label: 'Unit', sortable: false },
      { key: 'expiryValidity', label: 'Lifetime', sortable: false },
      { key: 'status', label: 'State', sortable: false },
      { key: 'createdAt', label: 'Added On', sortable: false },
    ],
    [],
  );

  const renderCell = (item: PaymentLink, key: keyof PaymentLink | string) => {
    switch (key) {
      case 'name':
        return <div className="text-sm font-medium text-slate-800 dark:text-slate-100">{item.name}</div>;
      case 'link':
        return (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="block max-w-[220px] truncate font-mono text-[12px] text-sky-600 hover:underline dark:text-sky-400"
          >
            {item.link}
          </a>
        );
      case 'amount':
        return (
          <div className="text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-100">
            {item.amount ? parseFloat(item.amount).toFixed(2) : 'Custom'}
          </div>
        );
      case 'currency':
        return (
          <Badge
            variant="outline"
            className="rounded-md border-sky-100 bg-sky-50/80 px-1.5 font-mono text-[11px] font-medium text-sky-700 shadow-none dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300"
          >
            {item.currency}
          </Badge>
        );
      case 'expiryValidity':
        return <div className="text-[12px] text-slate-500">{item.expiryValidity}</div>;
      case 'status': {
        const keyStatus = String(item.status || '').toLowerCase();
        const label =
          LINK_STATE_LABEL[keyStatus] ||
          (item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : '—');
        const live = keyStatus === 'active';
        return (
          <Badge
            variant="outline"
            className={cn(
              'rounded-md border px-2 py-0.5 text-[11px] font-medium shadow-none',
              live
                ? 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
            )}
          >
            {label}
          </Badge>
        );
      }
      case 'createdAt':
        return (
          <div className="text-[12px] tabular-nums text-slate-500">
            {new Date(item.createdAt).toLocaleDateString()}
          </div>
        );
      default: {
        const value = item[key as keyof PaymentLink];
        return <div className="text-sm text-slate-700">{value != null ? String(value) : '—'}</div>;
      }
    }
  };

  const actions: TableAction<PaymentLink>[] = [
    {
      label: 'Edit',
      icon: Pencil,
      route: (row: PaymentLink) => `/payment-links/${row.id}/edit`,
    },
    {
      label: 'Delete',
      icon: Trash2,
      onClick: (row: PaymentLink) => {
        setPaymentLinkToDelete(row);
        setDeleteDialogOpen(true);
      },
      variant: 'destructive',
      separator: true,
    },
  ];

  const handleDelete = async () => {
    if (!paymentLinkToDelete) return;

    try {
      const response = await deleteUserPaymentLink(paymentLinkToDelete.id);
      handleApiResponse(response, {
        onSuccess: () => {
          toast.success('Payment link deleted successfully');
          fetchPaymentLinks(requestCursor, limit);
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Failed to delete payment link');
        },
      });
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setPaymentLinkToDelete(null);
      setDeleteDialogOpen(false);
    }
  };

  return (
    <>
      <Container>
        <div className="mb-1 flex flex-col gap-3 border-b border-sky-100/80 pb-4 pt-1 sm:flex-row sm:items-end sm:justify-between dark:border-sky-900/40">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600/80 dark:text-sky-300/80">
              Checkout
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
              Payment Links
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Brand templates and shareable checkout links for customers.
            </p>
          </div>
          {activeTab === 'payment-link' && (
            <Button
              variant="primary"
              size="sm"
              className="rounded-lg bg-sky-500 text-white hover:bg-sky-600"
              onClick={() => {
                window.location.href = '/payment-links/create';
              }}
            >
              <Plus className="mr-1 h-4 w-4" />
              New Link
            </Button>
          )}
        </div>
      </Container>

      <Container className="pt-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4 rounded-xl border border-sky-100 bg-sky-50/50 p-1 dark:border-sky-900/40 dark:bg-sky-950/20">
            <TabsTrigger value="payment-template" className="rounded-lg">
              Brand Templates
            </TabsTrigger>
            <TabsTrigger value="payment-link" className="rounded-lg">
              Live Links
            </TabsTrigger>
          </TabsList>

          <TabsContent value="payment-template">
            <PaymentTemplatesTabContent />
          </TabsContent>

          <TabsContent value="payment-link">
            <TableComp
              data={paymentLinks}
              headers={headers}
              renderCell={renderCell}
              actions={actions}
              enableCheckbox={false}
              searchPlaceholder="Search title, value, or unit..."
              searchKeys={['name', 'amount', 'currency']}
              getRowId={(row: PaymentLink) => String(row.id)}
              pagination={{
                pageSize: limit,
                onPageSizeChange: handlePageSizeChange,
              }}
              cursorPagination={{
                meta,
                onNext: handleCursorNext,
                onPrev: handleCursorPrev,
                canGoPrev,
              }}
              loading={loading}
            />
          </TabsContent>
        </Tabs>
      </Container>

      <ConfirmComp
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Link"
        message={
          paymentLinkToDelete
            ? `Delete "${paymentLinkToDelete.name}"? This cannot be undone.`
            : 'Delete this link? This cannot be undone.'
        }
        confirmLabel="Yes, Delete"
        cancelLabel="Cancel"
        variant="destructive"
        onConfirm={handleDelete}
        onCancel={() => {
          setPaymentLinkToDelete(null);
          setDeleteDialogOpen(false);
        }}
      />
    </>
  );
}
