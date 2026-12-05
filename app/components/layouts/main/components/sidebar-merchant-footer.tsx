'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell } from 'lucide-react';
import { MerchantNotificationsSheet } from '@/partials/topbar/merchant-notifications-sheet';
import { UserDropdownMenu } from '@/partials/topbar/user-dropdown-menu';
import { useMerchantNotifications } from '@/hooks/use-merchant-notifications';
import { useAuth } from '@/hooks/use-auth';
import { useSettings } from '@/providers/settings-provider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  getMerchantProfiles,
  type MerchantProfileListResponse,
} from '@/lib/services/user/merchant-profile';

const MERCHANT_PREFIXES = [
  '/dashboard',
  '/acquirer-accounts',
  '/acquirer-requests',
  '/transactions',
  '/risk-compliance',
  '/routing',
  '/cascading',
  '/support',
  '/payment-links',
  '/profile',
  '/profile-selection',
  '/rates',
  '/config',
  '/wallet',
  '/settings',
  '/reports',
  '/payouts',
  '/settlement',
  '/onboarding',
];

export function SidebarMerchantFooter() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { settings } = useSettings();
  const collapsed = settings.layouts.main.sidebarCollapse;
  const { unreadCount, refresh } = useMerchantNotifications();
  const [profileLabel, setProfileLabel] = useState<string | null>(null);

  const isMerchantRoute = useMemo(
    () => MERCHANT_PREFIXES.some((route) => pathname.startsWith(route)),
    [pathname],
  );

  const fullUser = useMemo(() => {
    if (user?.merchantProfiles || user?.industry) return user;
    if (typeof window === 'undefined') return user;
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : user;
    } catch {
      return user;
    }
  }, [user]);

  useEffect(() => {
    if (!isMerchantRoute) {
      setProfileLabel(null);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const resp = await getMerchantProfiles();
        if (!alive || resp.status !== 200) return;
        const payload = resp.data as MerchantProfileListResponse | undefined;
        if (!payload?.success || !Array.isArray(payload.data) || !payload.data.length) {
          setProfileLabel(null);
          return;
        }
        const primary = payload.data.find((p) => p.isPrimary) ?? payload.data[0];
        const label = (primary as any).industryName || primary.merchantProfileName;
        setProfileLabel(label || null);
      } catch {
        if (alive) setProfileLabel(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [isMerchantRoute, pathname]);

  const merchantLabel = useMemo(() => {
    if (profileLabel) return profileLabel;
    const profiles = fullUser?.merchantProfiles;
    if (profiles?.length) {
      const primary = profiles.find((p: any) => p?.isPrimary) ?? profiles[0];
      return (
        primary?.industry?.name ||
        primary?.merchantProfileName ||
        primary?.name ||
        null
      );
    }
    return fullUser?.industry?.name || null;
  }, [fullUser, profileLabel]);

  if (!isMerchantRoute) return null;

  const initial = user?.email?.[0]?.toUpperCase() || 'U';

  return (
    <div
      className={cn(
        'shrink-0 border-t border-sky-100/90 bg-white/80 px-3 py-3 backdrop-blur-sm dark:border-sky-900/40 dark:bg-slate-950/40',
        collapsed ? 'lg:px-2' : 'lg:px-3',
      )}
    >
      {!collapsed && merchantLabel && (
        <Link
          href="/profile-selection"
          className="mb-2.5 block truncate rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-center text-[11px] font-medium text-amber-800 transition-colors hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
          title={merchantLabel}
        >
          {merchantLabel}
        </Link>
      )}

      <div className={cn('flex items-center', collapsed ? 'justify-center gap-1.5' : 'justify-between gap-2')}>
        <MerchantNotificationsSheet
          trigger={
            <Button
              variant="ghost"
              mode="icon"
              shape="circle"
              className="relative size-9 overflow-visible hover:bg-sky-50 hover:[&_svg]:text-sky-600 dark:hover:bg-sky-950/40"
              aria-label="Updates"
            >
              <Bell className="size-4" />
              {unreadCount > 0 && (
                <Badge
                  variant="outline"
                  className="pointer-events-none absolute -right-0.5 -top-0.5 z-10 flex h-5 min-w-5 items-center justify-center border-sky-200 bg-sky-500 px-1 py-0 text-[10px] font-bold text-white shadow-sm dark:border-sky-700"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
              )}
            </Button>
          }
          unreadCount={unreadCount}
          onNotificationUpdate={refresh}
        />

        <UserDropdownMenu
          trigger={
            <div
              className="flex size-9 cursor-pointer items-center justify-center rounded-full border-2 border-sky-300/80 bg-sky-50 text-sm font-semibold uppercase text-sky-600 transition-colors hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
              title={user?.email || 'Profile'}
            >
              {initial}
            </div>
          }
        />
      </div>
    </div>
  );
}
