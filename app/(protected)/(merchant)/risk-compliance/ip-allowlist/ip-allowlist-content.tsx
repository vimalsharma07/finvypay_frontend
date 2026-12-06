'use client';

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { X, Trash2, Save, LoaderCircleIcon, Pencil, Search } from 'lucide-react';
import { Container } from '@/components/common/container';
import { TableActionMenu, TableActionMenuItem } from '@/app/(protected)/components/table-action-menu';
import {
  getUserIpWhitelist,
  deleteUserIpWhitelist,
  updateUserIpWhitelist,
  createUserIpWhitelist,
  IpWhitelist,
  IpWhitelistListResponse,
} from '@/lib/services/user/ip-whitelist';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { Badge } from '@/components/ui/badge';
import {
  ColumnDef,
  getCoreRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { CursorDataGridPagination } from '@/components/ui/cursor-data-grid-pagination';
import { useCursorPagination } from '@/lib/hooks/use-cursor-pagination';
import type { CursorPaginationMeta } from '@/lib/types/pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import {
  modernTableLayout,
  modernTableClassNames,
  modernTableCardClasses,
} from '@/app/(protected)/components/table-comp';
import {
  Card,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTable,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { DynamicAddIpDialog } from '@/components/dialogs';

/** Display labels only — API values stay approved / pending / rejected */
const STATUS_LABEL: Record<string, string> = {
  approved: 'Success',
  pending: 'Pending',
  rejected: 'Declined',
};

/** Match transactions Result Success (sky) — display only */
const STATUS_PILL: Record<string, string> = {
  approved:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300',
  pending:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400',
  rejected:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300',
};

function statusKey(status?: string | null) {
  return (status || '').toLowerCase();
}

function statusLabel(status?: string | null) {
  const key = statusKey(status);
  return STATUS_LABEL[key] || status || '—';
}

export function UserIpAllowlistPageContent({
  addDialogOpen,
  onAddDialogOpenChange,
}: {
  addDialogOpen?: boolean;
  onAddDialogOpenChange?: (open: boolean) => void;
}) {
  const [ipWhitelist, setIpWhitelist] = useState<IpWhitelist[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<CursorPaginationMeta | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [ipToDelete, setIpToDelete] = useState<IpWhitelist | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [ipToEdit, setIpToEdit] = useState<IpWhitelist | null>(null);
  const [updating, setUpdating] = useState(false);
  const [editIp, setEditIp] = useState('');
  const [internalAddDialogOpen, setInternalAddDialogOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  const addDialogOpenState = addDialogOpen !== undefined ? addDialogOpen : internalAddDialogOpen;
  const setAddDialogOpen = onAddDialogOpenChange || setInternalAddDialogOpen;

  const { requestCursor, reset: resetCursor, goNext, goPrev, canGoPrev } = useCursorPagination();
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchIpWhitelist = useCallback(
    async (
      cursor: string | undefined,
      pageLimit: number,
      sortField: string,
      sortDir: 'ASC' | 'DESC',
    ) => {
      setLoading(true);
      try {
        const response = await getUserIpWhitelist({
          ...(cursor ? { cursor } : {}),
          limit: pageLimit,
          sortBy: sortField,
          sortOrder: sortDir,
        });
        handleApiResponse<IpWhitelistListResponse>(response, {
          onSuccess: (data) => {
            if (data?.success && Array.isArray(data.data)) {
              setIpWhitelist(data.data);
              setMeta(data.meta ?? null);
            } else {
              toast.error('Could not load network gate entries');
            }
          },
          onError: (errorMessage) => {
            toast.error(errorMessage || 'Could not load network gate entries');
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
    fetchIpWhitelist(requestCursor, limit, sortBy, sortOrder);
  }, [fetchIpWhitelist, requestCursor, limit, sortBy, sortOrder]);

  const filteredData = useMemo(() => {
    if (!searchQuery) return ipWhitelist;
    const q = searchQuery.toLowerCase();
    return ipWhitelist.filter((item) => {
      const raw = statusKey(item.status);
      const label = statusLabel(item.status).toLowerCase();
      return item.ip?.toLowerCase().includes(q) || raw.includes(q) || label.includes(q);
    });
  }, [searchQuery, ipWhitelist]);

  const handleAddIp = async (ips: string[]) => {
    setAdding(true);
    try {
      const response = await createUserIpWhitelist({ ip: ips });
      handleApiResponse(response, {
        onSuccess: () => {
          toast.success('Address submitted for review');
          setAddDialogOpen(false);
          fetchIpWhitelist(requestCursor, limit, sortBy, sortOrder);
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Could not add address');
        },
        onValidationError: (_errors, messages) => {
          toast.error(Array.isArray(messages) ? messages.join(', ') : messages);
        },
      });
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdateIp = async () => {
    if (!ipToEdit || !editIp.trim()) {
      toast.error('Enter a valid IP address');
      return;
    }

    setUpdating(true);
    try {
      const response = await updateUserIpWhitelist(ipToEdit.id, { ip: editIp.trim() });
      handleApiResponse(response, {
        onSuccess: () => {
          toast.success('Address updated');
          setEditDialogOpen(false);
          setIpToEdit(null);
          setEditIp('');
          fetchIpWhitelist(requestCursor, limit, sortBy, sortOrder);
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Could not update address');
        },
        onValidationError: (_errors, messages) => {
          toast.error(Array.isArray(messages) ? messages.join(', ') : messages);
        },
      });
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteIp = async () => {
    if (!ipToDelete) return;

    setDeleting(true);
    try {
      const response = await deleteUserIpWhitelist(ipToDelete.id);
      handleApiResponse(response, {
        onSuccess: () => {
          toast.success('Address removed');
          setDeleteDialogOpen(false);
          setIpToDelete(null);
          fetchIpWhitelist(requestCursor, limit, sortBy, sortOrder);
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Could not remove address');
        },
      });
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setDeleting(false);
    }
  };

  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });

  const handleCursorNext = useCallback(() => {
    if (meta?.nextCursor) goNext(meta.nextCursor);
  }, [meta?.nextCursor, goNext]);

  const handleCursorPrev = useCallback(() => {
    goPrev();
  }, [goPrev]);

  const columns = useMemo<ColumnDef<IpWhitelist>[]>(
    () => [
      {
        accessorKey: 'ip',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title="Address" />
        ),
        cell: ({ row }) => (
          <div className="font-mono text-sm font-medium text-slate-700 dark:text-slate-300">
            {row.original.ip}
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title="State" />
        ),
        cell: ({ row }) => {
          const key = statusKey(row.original.status);
          return (
            <Badge
              variant="outline"
              size="sm"
              className={cn(
                'rounded-md border px-2 py-0.5 font-medium shadow-none',
                STATUS_PILL[key] ||
                  'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
              )}
            >
              {statusLabel(row.original.status)}
            </Badge>
          );
        },
      },
      {
        id: 'actions',
        header: ({ column }) => (
          <DataGridColumnHeader column={column} title="Manage" />
        ),
        cell: ({ row }) => {
          const actions: TableActionMenuItem<IpWhitelist>[] = [
            {
              label: 'Edit',
              icon: Pencil,
              onClick: () => {
                setIpToEdit(row.original);
                setEditIp(row.original.ip);
                setEditDialogOpen(true);
              },
            },
            {
              label: 'Remove',
              icon: Trash2,
              onClick: () => {
                setIpToDelete(row.original);
                setDeleteDialogOpen(true);
              },
              variant: 'destructive',
              separator: true,
            },
          ];
          return <TableActionMenu row={row.original} actions={actions} />;
        },
        enableSorting: false,
        size: 100,
      },
    ],
    [],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: 1,
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(sorting) : updater;
      setSorting(next);
      if (next.length > 0) {
        setSortBy(next[0].id);
        setSortOrder(next[0].desc ? 'DESC' : 'ASC');
        resetCursor();
      }
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === 'function' ? updater(pagination) : updater;
      if (next.pageSize !== pagination.pageSize) {
        setLimit(next.pageSize);
        resetCursor();
        setPagination({ pageIndex: 0, pageSize: next.pageSize });
      } else {
        setPagination(next);
      }
    },
    getRowId: (row) => String(row.id),
    state: { sorting, pagination },
  });

  return (
    <Fragment>
      <Container>
        <div className="mb-4 rounded-2xl border border-sky-200/70 bg-linear-to-r from-sky-50 via-white to-slate-50 px-4 py-3 dark:border-sky-900/40 dark:from-sky-950/40 dark:via-slate-950 dark:to-slate-950">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-700/80 dark:text-sky-300/80">
            Traffic filter
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Success entries are live. Pending waits for review.
          </p>
        </div>

        <DataGrid
          table={table}
          recordCount={filteredData.length}
          isLoading={loading}
          tableLayout={modernTableLayout}
          tableClassNames={modernTableClassNames}
        >
          <Card className={modernTableCardClasses.card}>
            <CardHeader className={modernTableCardClasses.header}>
              <CardHeading>
                <div className="relative my-2 w-full max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Find address or state…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={cn(
                      'h-9 rounded-xl border-sky-200/70 bg-background pl-10 pr-9 text-sm',
                      'focus-visible:border-sky-400/50 focus-visible:ring-sky-400/20',
                      searchQuery && 'border-sky-300 bg-sky-50/40',
                    )}
                  />
                  {searchQuery.length > 0 && (
                    <Button
                      mode="icon"
                      variant="ghost"
                      className="absolute right-1.5 top-1/2 h-6 w-6 -translate-y-1/2"
                      onClick={() => setSearchQuery('')}
                    >
                      <X className="size-3.5" />
                    </Button>
                  )}
                </div>
              </CardHeading>
            </CardHeader>
            <CardTable className={modernTableCardClasses.table}>
              <ScrollArea className="w-full">
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>
            <CardFooter className={modernTableCardClasses.footer}>
              <CursorDataGridPagination
                meta={meta}
                onNext={handleCursorNext}
                onPrev={handleCursorPrev}
                canGoPrev={canGoPrev}
                rowCount={filteredData.length}
              />
            </CardFooter>
          </Card>
        </DataGrid>
      </Container>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update address</DialogTitle>
            <DialogDescription>Change the IP for this network gate entry.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="ip">Address</Label>
            <Input
              id="ip"
              placeholder="e.g. 192.168.1.1"
              className="font-mono rounded-xl"
              value={editIp}
              onChange={(e) => setEditIp(e.target.value)}
              disabled={updating}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => {
                setEditDialogOpen(false);
                setIpToEdit(null);
                setEditIp('');
              }}
              disabled={updating}
            >
              <X className="h-4 w-4 me-1" />
              Cancel
            </Button>
            <Button
              variant="primary"
              className="rounded-xl"
              onClick={handleUpdateIp}
              disabled={updating || !editIp.trim()}
            >
              <Save className="h-4 w-4 me-1" />
              {updating ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DynamicAddIpDialog
        open={addDialogOpenState}
        onOpenChange={setAddDialogOpen}
        onSubmit={handleAddIp}
        isSubmitting={adding}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove address</AlertDialogTitle>
            <AlertDialogDescription>
              Remove &quot;{ipToDelete?.ip}&quot; from the network gate? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              <X className="h-4 w-4 me-1" />
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteIp}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? (
                <>
                  <LoaderCircleIcon className="h-4 w-4 animate-spin me-1" />
                  Removing…
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 me-1" />
                  Remove
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Fragment>
  );
}
