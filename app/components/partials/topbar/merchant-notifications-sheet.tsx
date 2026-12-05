'use client';

import { ReactNode, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCheck,
  Loader2,
  Info,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  RefreshCw,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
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
  getMerchantNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  type Notification,
  type NotificationListMeta,
} from '@/lib/services/user/notifications';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface MerchantNotificationsSheetProps {
  trigger: ReactNode;
  unreadCount?: number;
  onNotificationUpdate?: () => void;
}

function toneFor(type: string, severity: string) {
  const key = (severity || type || 'info').toLowerCase();
  if (key === 'error') {
    return {
      icon: XCircle,
      wrap: 'bg-rose-50 text-rose-500 ring-rose-100 dark:bg-rose-950/30 dark:text-rose-300 dark:ring-rose-900/40',
      bar: 'border-l-rose-300',
    };
  }
  if (key === 'warning') {
    return {
      icon: AlertTriangle,
      wrap: 'bg-amber-50 text-amber-500 ring-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-900/40',
      bar: 'border-l-amber-300',
    };
  }
  if (key === 'success') {
    return {
      icon: CheckCircle2,
      wrap: 'bg-sky-50 text-sky-500 ring-sky-100 dark:bg-sky-950/30 dark:text-sky-300 dark:ring-sky-900/40',
      bar: 'border-l-sky-300',
    };
  }
  return {
    icon: Info,
    wrap: 'bg-cyan-50 text-cyan-600 ring-cyan-100 dark:bg-cyan-950/30 dark:text-cyan-300 dark:ring-cyan-900/40',
    bar: 'border-l-cyan-300',
  };
}

function timeAgo(dateString: string) {
  try {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
}

export function MerchantNotificationsSheet({
  trigger,
  unreadCount = 0,
  onNotificationUpdate,
}: MerchantNotificationsSheetProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [meta, setMeta] = useState<NotificationListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [markingAsRead, setMarkingAsRead] = useState<string | null>(null);
  const [markingAllAsRead, setMarkingAllAsRead] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [notificationToDelete, setNotificationToDelete] = useState<Notification | null>(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getMerchantNotifications({
        limit: 20,
        includeDeleted: false,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
      });

      handleApiResponse(response, {
        onSuccess: (data) => {
          if (data?.success && data.data) {
            setNotifications(data.data);
            setMeta(data.meta || null);
          }
        },
        onError: (errorMessage) => {
          console.error('Failed to fetch notifications:', errorMessage);
          toast.error(errorMessage || 'Failed to load notifications');
        },
      });
    } catch (error) {
      console.error('Notification fetch error:', error);
      toast.error('Unexpected error while loading notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchNotifications();
  }, [isOpen, fetchNotifications]);

  const handleMarkAsRead = async (notificationId: string) => {
    setMarkingAsRead(notificationId);
    try {
      const response = await markNotificationAsRead(notificationId);
      handleApiResponse(response, {
        onSuccess: () => {
          setNotifications((prev) =>
            prev.map((n) =>
              n.id === notificationId
                ? { ...n, isRead: true, readAt: new Date().toISOString() }
                : n,
            ),
          );
          setMeta((prev) =>
            prev
              ? { ...prev, unreadCount: Math.max(0, (prev.unreadCount || 0) - 1) }
              : prev,
          );
          onNotificationUpdate?.();
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Failed to mark notification as read');
        },
      });
    } catch (error) {
      console.error('Mark as read error:', error);
      toast.error('Unexpected error while marking notification as read');
    } finally {
      setMarkingAsRead(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    setMarkingAllAsRead(true);
    try {
      const response = await markAllNotificationsAsRead();
      handleApiResponse(response, {
        onSuccess: () => {
          setNotifications((prev) =>
            prev.map((n) => ({
              ...n,
              isRead: true,
              readAt: new Date().toISOString(),
            })),
          );
          setMeta((prev) => (prev ? { ...prev, unreadCount: 0 } : prev));
          toast.success('All updates marked as read');
          onNotificationUpdate?.();
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Failed to mark all as read');
        },
      });
    } catch (error) {
      console.error('Mark all as read error:', error);
      toast.error('Unexpected error while marking all as read');
    } finally {
      setMarkingAllAsRead(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!notificationToDelete) return;
    const notificationId = notificationToDelete.id;
    setDeletingId(notificationId);
    try {
      const response = await deleteNotification(notificationId);
      handleApiResponse(response, {
        onSuccess: () => {
          setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
          setMeta((prev) =>
            prev
              ? {
                  ...prev,
                  totalCount: Math.max(0, (prev.totalCount || 0) - 1),
                  unreadCount: Math.max(
                    0,
                    (prev.unreadCount || 0) - (notificationToDelete.isRead ? 0 : 1),
                  ),
                }
              : prev,
          );
          toast.success('Update removed');
          onNotificationUpdate?.();
          setDeleteDialogOpen(false);
          setNotificationToDelete(null);
        },
        onError: (errorMessage) => {
          toast.error(errorMessage || 'Failed to delete notification');
        },
      });
    } catch (error) {
      console.error('Delete notification error:', error);
      toast.error('Unexpected error while deleting notification');
    } finally {
      setDeletingId(null);
    }
  };

  const unread = meta?.unreadCount ?? unreadCount;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="inset-5 start-auto h-auto gap-0 rounded-2xl border border-sky-100 p-0 sm:w-[440px] sm:max-w-none dark:border-sky-900/40 [&_[data-slot=sheet-close]]:end-4 [&_[data-slot=sheet-close]]:top-4">
        <SheetHeader className="mb-0 space-y-0 border-b border-sky-100 bg-[linear-gradient(135deg,#f0f9ff_0%,#ffffff_55%,#ecfeff_100%)] px-4 py-4 dark:border-sky-900/40 dark:bg-[linear-gradient(135deg,#0c1929_0%,#0f172a_60%,#083344_100%)]">
          <SheetTitle className="flex items-center justify-between gap-2 pr-8 text-left">
            <span className="flex items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300">
                <Bell className="size-4" />
              </span>
              <span className="text-base font-semibold text-slate-800 dark:text-slate-50">
                Updates
              </span>
            </span>
            {unread > 0 && (
              <Badge
                variant="outline"
                className="rounded-md border-sky-200 bg-white px-2 py-0.5 text-[11px] font-medium text-sky-700 shadow-none dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
              >
                {unread} new
              </Badge>
            )}
          </SheetTitle>
          <p className="pl-10 text-xs text-slate-500 dark:text-slate-400">
            Account alerts, approvals, and payment activity.
          </p>
        </SheetHeader>

        <SheetBody className="p-0">
          <ScrollArea className="h-[calc(100vh-12rem)]">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin text-sky-500" />
                Loading updates...
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-500 ring-1 ring-sky-100 dark:bg-sky-950/40 dark:ring-sky-900/50">
                  <Sparkles className="size-6" />
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-slate-500">
                  New updates about rates, onboarding, and payments will show up here.
                </p>
              </div>
            ) : (
              <ul className="space-y-2 p-3">
                {notifications.map((notification) => {
                  const tone = toneFor(notification.type, notification.severity);
                  const Icon = tone.icon;
                  return (
                    <li
                      key={notification.id}
                      className={cn(
                        'rounded-xl border border-slate-100 bg-white p-3.5 shadow-[0_8px_24px_-18px_rgba(14,165,233,0.35)] transition-colors dark:border-slate-800 dark:bg-card',
                        !notification.isRead && `border-l-[3px] ${tone.bar} bg-sky-50/40 dark:bg-sky-950/15`,
                      )}
                    >
                      <div className="flex gap-3">
                        <span
                          className={cn(
                            'mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg ring-1',
                            tone.wrap,
                          )}
                        >
                          <Icon className="size-3.5" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h4
                              className={cn(
                                'text-sm leading-snug',
                                notification.isRead
                                  ? 'font-medium text-slate-600 dark:text-slate-300'
                                  : 'font-semibold text-slate-800 dark:text-slate-50',
                              )}
                            >
                              {notification.title}
                            </h4>
                            <div className="flex shrink-0 items-center gap-1">
                              {!notification.isRead && (
                                <span className="size-1.5 rounded-full bg-sky-400" />
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                mode="icon"
                                className="size-6 text-slate-400 hover:text-rose-500"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNotificationToDelete(notification);
                                  setDeleteDialogOpen(true);
                                }}
                                disabled={deletingId === notification.id}
                              >
                                {deletingId === notification.id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <Trash2 className="size-3" />
                                )}
                              </Button>
                            </div>
                          </div>

                          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
                            {notification.message}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="text-[11px] text-slate-400">
                              {timeAgo(notification.createdAt)}
                            </span>
                            {notification.tag && (
                              <span className="rounded-md border border-sky-100 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300">
                                {notification.tag}
                              </span>
                            )}
                          </div>

                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {notification.actionUrl && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 gap-1 rounded-md border-sky-200 bg-white px-2 text-[11px] text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-300"
                                asChild
                              >
                                <Link href={notification.actionUrl}>
                                  Open
                                  <ArrowRight className="size-3" />
                                </Link>
                              </Button>
                            )}
                            {!notification.isRead && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-[11px] text-slate-500 hover:text-sky-700"
                                onClick={() => handleMarkAsRead(notification.id)}
                                disabled={markingAsRead === notification.id}
                              >
                                {markingAsRead === notification.id ? (
                                  <Loader2 className="mr-1 size-3 animate-spin" />
                                ) : null}
                                Mark read
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </ScrollArea>
        </SheetBody>

        <footer className="shrink-0 border-t border-sky-100 bg-sky-50/40 px-3 py-3 dark:border-sky-900/40 dark:bg-sky-950/20">
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9 flex-1 gap-1.5 rounded-lg border-sky-200 bg-white text-slate-700 hover:bg-sky-50 dark:border-sky-800 dark:bg-card"
              onClick={handleMarkAllAsRead}
              disabled={markingAllAsRead || unread === 0}
            >
              {markingAllAsRead ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <CheckCheck className="size-3.5 text-sky-500" />
              )}
              Clear all
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 flex-1 gap-1.5 rounded-lg border-sky-200 bg-white text-slate-700 hover:bg-sky-50 dark:border-sky-800 dark:bg-card"
              onClick={fetchNotifications}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="size-3.5 text-sky-500" />
              )}
              Refresh
            </Button>
          </div>
        </footer>
      </SheetContent>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="sm:max-w-[400px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove update?</AlertDialogTitle>
            <AlertDialogDescription>
              Delete &quot;{notificationToDelete?.title || 'this update'}&quot;? This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeleteDialogOpen(false);
                setNotificationToDelete(null);
              }}
              disabled={!!deletingId}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={!!deletingId}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingId ? <Loader2 className="mr-1 size-4 animate-spin" /> : <Trash2 className="mr-1 size-4" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
