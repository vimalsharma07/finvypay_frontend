'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import {
  getMerchantProfiles,
  setPrimaryMerchantProfile,
  type MerchantProfileListResponse,
} from '@/lib/services/user/merchant-profile';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Container } from '@/components/common/container';

function resolveFullUser(user: any) {
  if (user?.merchantProfiles || user?.industry) return user;
  if (typeof window === 'undefined') return user;
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : user;
  } catch {
    return user;
  }
}

function profileLabel(profile: any, fallback = 'Workspace') {
  return profile?.industryName || profile?.merchantProfileName || fallback;
}

export default function UserProfileSelectionPage() {
  const { user } = useAuth();
  const router = useRouter();

  const fullUser = useMemo(() => resolveFullUser(user), [user]);
  const [profilesFromApi, setProfilesFromApi] = useState<Array<any>>([]);
  const [loading, setLoading] = useState(true);
  const [switchingProfileId, setSwitchingProfileId] = useState<string | null>(null);

  useEffect(() => {
    const loadProfiles = async () => {
      setLoading(true);
      try {
        const resp = await getMerchantProfiles();
        if (resp.status === 200) {
          const payload = resp.data as MerchantProfileListResponse | undefined;
          if (payload?.success && Array.isArray(payload.data)) {
            setProfilesFromApi(payload.data);
          }
        }
      } catch {
        // ignore and fall back to user data
      } finally {
        setLoading(false);
      }
    };

    loadProfiles();
  }, []);

  const handleSwitchProfile = async (profile: any) => {
    const id = profile?.id;
    if (!id || profile.isPrimary) return;

    try {
      setSwitchingProfileId(String(id));
      const resp = await setPrimaryMerchantProfile(id);
      if (resp.status !== 200 || resp.error) {
        toast.error(resp.error || 'Failed to switch profile');
        return;
      }
      toast.success('Active workspace updated');

      const refreshed = await getMerchantProfiles();
      if (refreshed.status === 200) {
        const payload = refreshed.data as MerchantProfileListResponse | undefined;
        if (payload?.success && Array.isArray(payload.data)) {
          const updatedProfiles = payload.data;
          setProfilesFromApi(updatedProfiles);

          if (typeof window !== 'undefined') {
            try {
              const raw = localStorage.getItem('user');
              if (raw) {
                const parsed = JSON.parse(raw);
                parsed.merchantProfiles = updatedProfiles;
                localStorage.setItem('user', JSON.stringify(parsed));
              }
            } catch {
              // ignore sync errors
            }
          }
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to switch profile');
    } finally {
      setSwitchingProfileId(null);
    }
  };

  const primaryFromApi = useMemo(() => {
    if (!profilesFromApi.length) return null;
    return profilesFromApi.find((p) => p.isPrimary) ?? profilesFromApi[0];
  }, [profilesFromApi]);

  const fallbackPrimaryProfile = useMemo(() => {
    const profiles = fullUser?.merchantProfiles;
    if (profiles?.length) return profiles.find((p: any) => p?.isPrimary) ?? profiles[0];
    return null;
  }, [fullUser]);

  const fallbackCards = useMemo(() => {
    if (profilesFromApi.length) return profilesFromApi;
    const profiles = fullUser?.merchantProfiles;
    if (profiles?.length) return profiles;
    return [
      {
        id: 'fallback',
        isPrimary: true,
        industryName:
          fallbackPrimaryProfile?.industry?.name ||
          fullUser?.industry?.name ||
          'Workspace',
      },
    ];
  }, [profilesFromApi, fullUser, fallbackPrimaryProfile]);

  const activeName = profileLabel(
    primaryFromApi || fallbackPrimaryProfile || fallbackCards[0],
    'Workspace',
  );

  return (
    <Container className="py-8 lg:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 overflow-hidden rounded-2xl border border-sky-100 bg-[linear-gradient(135deg,#f0f9ff_0%,#ffffff_52%,#ecfeff_100%)] px-5 py-5 dark:border-sky-900/40 dark:bg-[linear-gradient(135deg,#0c1929_0%,#0f172a_55%,#083344_100%)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-300">
            Workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
            Choose active profile
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pick the business profile to use across payments and reports.
            {activeName ? (
              <>
                {' '}
                Current: <span className="font-medium text-sky-700 dark:text-sky-300">{activeName}</span>
              </>
            ) : null}
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-500 dark:border-slate-800 dark:bg-card">
            <Loader2 className="size-4 animate-spin text-sky-500" />
            Loading profiles...
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {fallbackCards.map((profile: any) => {
              const name = profileLabel(profile);
              const initial = name?.[0]?.toUpperCase() || 'W';
              const isPrimary = Boolean(profile.isPrimary);
              const isSwitching = switchingProfileId === String(profile.id);

              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleSwitchProfile(profile)}
                  disabled={isPrimary || isSwitching || profile.id === 'fallback'}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-all',
                    isPrimary
                      ? 'border-sky-300 bg-sky-50/70 shadow-[0_10px_28px_-18px_rgba(14,165,233,0.45)] dark:border-sky-700 dark:bg-sky-950/30'
                      : 'border-slate-200 bg-white hover:border-sky-200 hover:bg-sky-50/40 dark:border-slate-800 dark:bg-card dark:hover:border-sky-800',
                    (isPrimary || profile.id === 'fallback') && 'cursor-default',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'inline-flex size-12 shrink-0 items-center justify-center rounded-xl text-lg font-semibold',
                        isPrimary
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300',
                      )}
                    >
                      {initial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {name}
                        </p>
                        {isPrimary && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300">
                            <Check className="size-3" />
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {isSwitching
                          ? 'Updating...'
                          : isPrimary
                            ? 'Currently selected workspace'
                            : 'Tap to make this your active profile'}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            You can switch again anytime from this page.
          </p>
          <Button
            onClick={() => router.push('/dashboard')}
            className="gap-1.5 rounded-lg bg-sky-500 text-white hover:bg-sky-600"
          >
            Continue to dashboard
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </Container>
  );
}
