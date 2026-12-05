'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { FlaskConical, Shield, LockKeyhole, Webhook, Loader2 } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Code } from '@/components/ui/code';
import { handleApiResponse } from '@/lib/utils/api-response-handler';
import { getApiCredentials, type ApiCredentialsData } from '@/lib/services/user/api-credentials';
import { toast } from 'sonner';
import type { LucideIcon } from 'lucide-react';

type CredentialKey = keyof ApiCredentialsData;

/** Frontend display names only — API field keys stay the same */
const CREDENTIAL_META: Record<
  CredentialKey,
  { label: string; hint: string; icon: LucideIcon; tone: string }
> = {
  testSecretKey: {
    label: 'Sandbox Token',
    hint: 'For test and sandbox calls only.',
    icon: FlaskConical,
    tone: 'bg-sky-50 text-sky-600 ring-sky-100 dark:bg-sky-950/40 dark:text-sky-300 dark:ring-sky-900/50',
  },
  liveSecretKey: {
    label: 'Production Token',
    hint: 'Use only in live environments. Keep private.',
    icon: Shield,
    tone: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-900/50 dark:text-slate-300 dark:ring-slate-700',
  },
  encryptionKey: {
    label: 'Cipher Key',
    hint: 'Encrypt sensitive payload fields.',
    icon: LockKeyhole,
    tone: 'bg-cyan-50 text-cyan-600 ring-cyan-100 dark:bg-cyan-950/30 dark:text-cyan-300 dark:ring-cyan-900/40',
  },
  webhookHash: {
    label: 'Callback Signature',
    hint: 'Verify inbound webhook payloads.',
    icon: Webhook,
    tone: 'bg-violet-50 text-violet-600 ring-violet-100 dark:bg-violet-950/30 dark:text-violet-300 dark:ring-violet-900/40',
  },
};

const CREDENTIAL_ORDER: CredentialKey[] = [
  'testSecretKey',
  'liveSecretKey',
  'encryptionKey',
  'webhookHash',
];

export default function UserConfigPage() {
  const [credentials, setCredentials] = useState<ApiCredentialsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCredentials = async () => {
      setLoading(true);
      try {
        const response = await getApiCredentials();
        handleApiResponse(response, {
          onSuccess: (data) => {
            if (data?.success && data.data) {
              setCredentials(data.data);
            } else {
              setCredentials(null);
              toast.error('No API credentials found for your account');
            }
          },
          onError: (message) => {
            toast.error(message || 'Failed to load API credentials');
          },
          silent: true,
        });
      } catch (error) {
        console.error('API credentials fetch error:', error);
        toast.error('An unexpected error occurred while fetching API credentials');
      } finally {
        setLoading(false);
      }
    };

    fetchCredentials();
  }, []);

  const items = useMemo(() => {
    if (!credentials) return [];
    return CREDENTIAL_ORDER.map((key) => ({
      key,
      value: credentials[key],
      ...CREDENTIAL_META[key],
    }));
  }, [credentials]);

  return (
    <Fragment>
      <Container>
        <div className="mb-1 overflow-hidden rounded-2xl border border-sky-100 bg-[linear-gradient(135deg,#f0f9ff_0%,#ffffff_50%,#ecfeff_100%)] px-5 py-5 dark:border-sky-900/40 dark:bg-[linear-gradient(135deg,#0c1929_0%,#0f172a_55%,#083344_100%)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-300">
            Developer tools
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-800 dark:text-slate-50">
            API Credentials
          </h1>
          <p className="mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
            Tokens and signatures for connecting your systems.
          </p>
        </div>
      </Container>

      <Container className="pt-4">
        <div className="mb-4 rounded-xl border border-cyan-100 bg-cyan-50/60 px-4 py-3 text-sm text-cyan-800 dark:border-cyan-900/40 dark:bg-cyan-950/20 dark:text-cyan-200">
          Keep secrets private. Use sandbox tokens in test, production tokens only in live.
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-500 dark:border-slate-800 dark:bg-card">
            <Loader2 className="size-4 animate-spin text-sky-500" />
            Loading config...
          </div>
        ) : !credentials ? (
          <div className="rounded-xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-card">
            No configuration data available.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-sky-100 bg-white shadow-[0_10px_30px_-20px_rgba(14,165,233,0.45)] dark:border-sky-900/40 dark:bg-card">
            <ul className="divide-y divide-sky-50 dark:divide-slate-800">
              {items.map(({ key, value, label, hint, icon: Icon, tone }) => (
                <li
                  key={key}
                  className="border-l-2 border-l-transparent px-4 py-4 transition-colors hover:border-l-sky-300 hover:bg-sky-50/40 sm:px-5 dark:hover:bg-sky-950/20"
                >
                  <div className="mb-2.5 flex items-start gap-3">
                    <span
                      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-lg ring-1 ${tone}`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {label}
                      </p>
                      <p className="text-[12px] text-slate-500">{hint}</p>
                    </div>
                  </div>
                  <Code showCopyButton copyText={value} className="w-full">
                    {value}
                  </Code>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Container>
    </Fragment>
  );
}
