import { ReactNode } from 'react';
import Link from 'next/link';
import { Moon, UserRound } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { performLogout } from '@/lib/utils/logout';
import { useTheme } from 'next-themes';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';

const APP_ROLES = ['admin', 'merchant', 'affiliate'];

function getRoleSlug(role: unknown): string | null {
  if (typeof role === 'string') return role;
  if (role && typeof role === 'object' && 'slug' in role && typeof (role as { slug: string }).slug === 'string') {
    return (role as { slug: string }).slug;
  }
  if (role && typeof role === 'object' && 'name' in role && typeof (role as { name: string }).name === 'string') {
    return (role as { name: string }).name;
  }
  if (role && typeof role === 'object' && 'type' in role && typeof (role as { type: string }).type === 'string') {
    return (role as { type: string }).type;
  }
  return null;
}

function getProfileHref(roleSlug: string | null): string {
  const r = roleSlug?.toLowerCase();
  if (r === 'admin' || r === 'super_admin') return '/admin/profile';
  if (r === 'affiliate') return '/affiliate/profile';
  return '/profile';
}

export function UserDropdownMenu({ trigger }: { trigger: ReactNode }) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const roleSlug = getRoleSlug(user?.role);
  const showProBadge = roleSlug ? !APP_ROLES.includes(roleSlug.toLowerCase()) : true;
  const profileHref = getProfileHref(roleSlug);
  const initial = (user?.email?.[0] || 'U').toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-64 overflow-hidden rounded-xl border-sky-100 p-0 shadow-[0_12px_30px_-16px_rgba(14,165,233,0.35)] dark:border-sky-900/40"
        side="top"
        align="start"
        sideOffset={10}
      >
        <div className="flex items-center gap-2.5 border-b border-sky-50 bg-sky-50/50 px-3 py-3 dark:border-sky-900/40 dark:bg-sky-950/20">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-sky-200 bg-sky-100 text-sm font-semibold uppercase text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            {user?.name ? (
              <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                {user.name}
              </p>
            ) : null}
            <p className="truncate text-xs text-slate-500">{user?.email || ''}</p>
          </div>
          {showProBadge && (
            <Badge
              variant="outline"
              className="rounded-md border-sky-200 bg-white px-1.5 text-[10px] font-medium text-sky-700 shadow-none dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
            >
              Pro
            </Badge>
          )}
        </div>

        <div className="p-1.5">
          <DropdownMenuItem asChild className="rounded-lg px-2.5 py-2">
            <Link href={profileHref} className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
              <UserRound className="size-4 text-sky-500" />
              My Account
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator className="my-1.5 bg-sky-50 dark:bg-sky-900/40" />

          <DropdownMenuItem
            className="rounded-lg px-2.5 py-2"
            onSelect={(event) => event.preventDefault()}
          >
            <Moon className="size-4 text-sky-500" />
            <div className="flex grow items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-200">Night Theme</span>
              <Switch
                size="sm"
                checked={theme === 'dark'}
                onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
              />
            </div>
          </DropdownMenuItem>
        </div>

        <div className="border-t border-sky-50 p-2 dark:border-sky-900/40">
          <Button
            variant="outline"
            size="sm"
            className="w-full rounded-lg border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            onClick={() => performLogout()}
          >
            Sign Out
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
