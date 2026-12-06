/**
 * Merchant Profile API Service
 * 
 * Centralized API calls for merchant profile operations
 */

import { http, ApiError } from '../../api';
import type { ApiResponse } from '../types';

// Merchant Profile types
export interface MerchantProfile {
  id: number;
  merchantProfileName: string;
  userId: number;
  industryId: number;
  isPrimary: boolean;
  status: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MerchantProfileListResponse {
  success: boolean;
  data: MerchantProfile[];
  message?: string;
}

export interface SetPrimaryProfileResponse {
  success: boolean;
  message?: string;
}

/**
 * Get all merchant profiles for the authenticated user
 */
export async function getMerchantProfiles(): Promise<ApiResponse<MerchantProfileListResponse>> {
  try {
    const data = await http.get('/merchant/profile/merchant-profiles');
    return {
      status: 200,
      data: data as MerchantProfileListResponse,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        status: error.status || 500,
        error: error.message,
      };
    }
    throw error;
  }
}

/**
 * Get primary merchant profile for the authenticated user
 */
export async function getPrimaryMerchantProfile(): Promise<ApiResponse<MerchantProfile>> {
  try {
    const data = await http.get('/merchant/profile/merchant-profiles/primary');
    return {
      status: 200,
      data: data as MerchantProfile,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        status: error.status || 500,
        error: error.message,
      };
    }
    throw error;
  }
}

/**
 * Set a merchant profile as primary for the authenticated user
 * 
 * @param profileId - ID of the merchant profile to set as primary
 */
export async function setPrimaryMerchantProfile(
  profileId: string | number
): Promise<ApiResponse<SetPrimaryProfileResponse>> {
  try {
    const data = await http.put(
      `/merchant/profile/merchant-profiles/${profileId}/primary`,
      undefined,
    );
    return {
      status: 200,
      data: data as SetPrimaryProfileResponse,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        status: error.status || 500,
        error: error.message,
      };
    }
    throw error;
  }
}

/**
 * Merchant Profile interface with extended fields (for use in UI components)
 */
export interface MerchantProfileWithIndustry {
  id: number | string;
  merchantProfileName?: string;
  userId?: number;
  industryId?: number;
  isPrimary?: boolean;
  status?: string;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  industry?: {
    id?: number;
    name?: string;
  };
}

const ACTIVE_MERCHANT_PROFILE_KEY = 'merchant_active_profile_id';

/** Persist the profile the merchant is currently working in (list pages / header). */
export function setActiveMerchantProfileId(profileId: string | number | null | undefined): void {
  if (typeof window === 'undefined') return;
  const id = profileId != null && String(profileId).trim() !== '' ? String(profileId) : '';
  if (id) sessionStorage.setItem(ACTIVE_MERCHANT_PROFILE_KEY, id);
  else sessionStorage.removeItem(ACTIVE_MERCHANT_PROFILE_KEY);
}

export function getActiveMerchantProfileId(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(ACTIVE_MERCHANT_PROFILE_KEY);
}

/**
 * Sync profile ID resolution for merchant pages.
 * Priority: URL → session active profile → user.merchantProfiles → localStorage user
 */
export function getUserProfileId(
  urlProfileId: string | null | undefined,
  user?: any
): string | null {
  if (urlProfileId) return urlProfileId;

  const active = getActiveMerchantProfileId();
  if (active) return active;

  if (user?.merchantProfiles && Array.isArray(user.merchantProfiles) && user.merchantProfiles.length > 0) {
    const primaryProfile = user.merchantProfiles.find((p: MerchantProfileWithIndustry) => p?.isPrimary);
    const selectedProfile: MerchantProfileWithIndustry | undefined =
      primaryProfile || user.merchantProfiles[0];
    if (selectedProfile?.id) return selectedProfile.id.toString();
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.merchantProfiles) && parsed.merchantProfiles.length > 0) {
          const primaryProfile = parsed.merchantProfiles.find(
            (p: MerchantProfileWithIndustry) => p?.isPrimary,
          );
          const selectedProfile: MerchantProfileWithIndustry | undefined =
            primaryProfile || parsed.merchantProfiles[0];
          if (selectedProfile?.id) return selectedProfile.id.toString();
        }
      }
    } catch {
      // ignore
    }
  }

  return null;
}

/**
 * Same as getUserProfileId, then falls back to GET /merchant/profile/merchant-profiles.
 * Use on create/edit pages so profileId is available even when auth user has no embedded profiles.
 */
export async function resolveUserProfileId(
  urlProfileId?: string | null,
  user?: any,
): Promise<string | null> {
  const sync = getUserProfileId(urlProfileId, user);
  if (sync) {
    setActiveMerchantProfileId(sync);
    return sync;
  }

  try {
    const resp = await getMerchantProfiles();
    const list = resp.data?.data;
    if (resp.status === 200 && resp.data?.success && Array.isArray(list) && list.length > 0) {
      const primary = list.find((p) => p.isPrimary);
      const id = primary?.id ?? list[0]?.id;
      if (id != null) {
        const resolved = String(id);
        setActiveMerchantProfileId(resolved);
        return resolved;
      }
    }
  } catch {
    // ignore
  }

  return null;
}

