'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Mail } from 'lucide-react';
import { Container } from '@/components/common/container';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useAuth } from '@/hooks/use-auth';
import { getAffiliateProfile, type AffiliateProfile } from '@/lib/services/affiliate/profile';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const labelClass = 'text-[11px] font-semibold uppercase tracking-wide text-slate-500';
const valueClass = 'mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100';

const SKY_PILL =
  'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-300';
const AMBER_PILL =
  'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400';
const ROSE_PILL =
  'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300';
const SLATE_PILL =
  'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-300';

function StatusPill({
  children,
  className,
}: {
  children: React.ReactNode;
  className: string;
}) {
  return (
    <Badge
      variant="outline"
      size="sm"
      className={cn('rounded-md border px-2 py-0.5 font-medium shadow-none capitalize', className)}
    >
      {children}
    </Badge>
  );
}

function kycPill(status: string | null | undefined) {
  if (!status) return <span className="text-sm text-slate-400">—</span>;
  const n = String(status).toLowerCase();
  if (n === 'approved' || n === 'active')
    return <StatusPill className={SKY_PILL}>Success</StatusPill>;
  if (n === 'pending') return <StatusPill className={AMBER_PILL}>Pending</StatusPill>;
  if (n === 'rejected' || n === 'failed')
    return <StatusPill className={ROSE_PILL}>{status}</StatusPill>;
  return <StatusPill className={SLATE_PILL}>{status}</StatusPill>;
}

function formatDate(v: string | null | undefined) {
  if (v == null) return '—';
  try {
    const d = new Date(v);
    return Number.isNaN(d.getTime())
      ? String(v)
      : d.toLocaleDateString(undefined, { dateStyle: 'medium' });
  } catch {
    return String(v);
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className={labelClass}>{label}</div>
      <div className={valueClass}>{children}</div>
    </div>
  );
}

export default function AffiliateProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<AffiliateProfile | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const response = await getAffiliateProfile();
        handleApiResponse(response, {
          onSuccess: (data) => {
            setProfile(data?.success && data.data ? data.data : null);
          },
          onError: (errorMessage) => {
            toast.error(errorMessage || 'Failed to load profile');
            setProfile(null);
          },
        });
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const displayUser = useMemo(() => {
    if (profile) return profile;
    return (user ?? {}) as Partial<AffiliateProfile>;
  }, [profile, user]);

  const initials = useMemo(() => {
    const source = displayUser?.name || displayUser?.email || '';
    const parts = String(source).trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return String(source).slice(0, 1).toUpperCase() || 'A';
  }, [displayUser]);

  return (
    <Container>
      <div className="mb-1 flex flex-col gap-3 border-b border-sky-100/80 pb-4 pt-1 dark:border-sky-900/40">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600/80 dark:text-sky-300/80">
            Workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
            Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Your affiliate account details and status.
          </p>
        </div>
      </div>

      {loading ? (
        <Card className="mt-4 overflow-hidden rounded-2xl border-sky-100 shadow-sm dark:border-sky-900/40">
          <CardContent className="flex items-center justify-center py-16">
            <Loader2 className="size-7 animate-spin text-sky-500" />
          </CardContent>
        </Card>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <Card className="overflow-hidden rounded-2xl border-sky-100 shadow-sm dark:border-sky-900/40">
            <CardHeader className="gap-3 border-b border-sky-100/80 bg-sky-50/40 dark:border-sky-900/40 dark:bg-sky-950/20">
              <div className="flex size-14 items-center justify-center rounded-xl bg-sky-50 text-base font-bold text-sky-600 ring-1 ring-sky-100 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-900/50">
                {initials}
              </div>
              <div className="min-w-0 space-y-1">
                <CardTitle className="text-lg text-slate-800 dark:text-slate-50">
                  {String(displayUser?.name ?? 'Affiliate')}
                </CardTitle>
                <CardDescription className="flex items-center gap-1.5 text-sm text-slate-500">
                  <Mail className="size-3.5 shrink-0" />
                  <span className="truncate">{String(displayUser?.email ?? '—')}</span>
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {displayUser?.role != null && (
                  <StatusPill className={SLATE_PILL}>{String(displayUser.role)}</StatusPill>
                )}
                {displayUser?.kycStatus != null && kycPill(displayUser.kycStatus)}
                {displayUser?.isBlocked != null && (
                  <StatusPill className={displayUser.isBlocked ? ROSE_PILL : SKY_PILL}>
                    {displayUser.isBlocked ? 'Blocked' : 'Active'}
                  </StatusPill>
                )}
              </div>
            </CardHeader>
          </Card>

          <Card className="overflow-hidden rounded-2xl border-sky-100 shadow-sm lg:col-span-2 dark:border-sky-900/40">
            <CardHeader className="border-b border-sky-100/80 bg-sky-50/40 py-3 dark:border-sky-900/40 dark:bg-sky-950/20">
              <CardTitle className="text-base text-slate-800 dark:text-slate-50">
                Account details
              </CardTitle>
              <CardDescription className="text-sm text-slate-500">
                Affiliate identity and security flags
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 pt-5 sm:grid-cols-2">
              <Field label="Name">
                {displayUser?.name != null ? String(displayUser.name) : '—'}
              </Field>
              <Field label="Email">
                {displayUser?.email != null ? String(displayUser.email) : '—'}
              </Field>
              <Field label="Role">
                {displayUser?.role != null ? String(displayUser.role) : '—'}
              </Field>
              <Field label="KYC">{kycPill(displayUser?.kycStatus)}</Field>
              <Field label="Unique ID">
                <span className="break-all font-mono text-xs font-medium text-slate-700 dark:text-slate-200">
                  {displayUser?.uniqueId ?? displayUser?.id ?? '—'}
                </span>
              </Field>
              {displayUser?.emailVerifiedAt != null && (
                <Field label="Email verified">{formatDate(displayUser.emailVerifiedAt)}</Field>
              )}
              {displayUser?.createdAt != null && (
                <Field label="Created">{formatDate(displayUser.createdAt)}</Field>
              )}
              {displayUser?.updatedAt != null && (
                <Field label="Updated">{formatDate(displayUser.updatedAt)}</Field>
              )}
              {profile?.provider != null && (
                <Field label="Provider">{String(profile.provider)}</Field>
              )}
              {profile?.isTwoFaEnabled != null && (
                <Field label="Two-factor">
                  {profile.isTwoFaEnabled ? 'Enabled' : 'Disabled'}
                </Field>
              )}
              {profile?.ipEnabled != null && (
                <Field label="IP allowlist">
                  {profile.ipEnabled ? 'Enabled' : 'Disabled'}
                </Field>
              )}
              {profile?.binEnabled != null && (
                <Field label="BIN checks">
                  {profile.binEnabled ? 'Enabled' : 'Disabled'}
                </Field>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </Container>
  );
}
