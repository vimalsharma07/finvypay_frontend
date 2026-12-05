import { http } from '@/lib/api';

/**
 * GET https://{API}/api/production/status/{transactionId}
 * Response: { success, status, orderReference, transactionId }
 * Absolute URL so /api/production/... hits the backend (not a Next route).
 */
export async function getProductionPaymentStatus(transactionId: string): Promise<{
  success?: boolean;
  status?: string;
  orderReference?: string;
  transactionId?: string;
  message?: string;
  [key: string]: unknown;
}> {
  const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  if (!base) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured');
  }
  const url = `${base}/api/production/status/${encodeURIComponent(transactionId.trim())}`;
  return http.get(url, { auth: false });
}
