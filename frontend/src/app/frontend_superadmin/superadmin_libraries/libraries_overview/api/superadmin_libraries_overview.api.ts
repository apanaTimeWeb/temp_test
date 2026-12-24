// RESPONSIBILITY: Typed API client for libraries_overview wired 1:1 to /api/v1/superadmin/libraries/directory.
// FLOW: Feature caller -> superadmin_libraries_overview.api.ts -> apiFetch -> backend LibraryDirectory controllers
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_LIBRARIES_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/config/superadmin_libraries_overview.url_config';
import { LibraryDirectoryRowResponseSchema } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/schemas/SuperadminLibrariesOverviewSchema';

export const SUPERADMIN_LIBRARIES_OVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_LIBRARIES_OVERVIEW',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_LIBRARIES_OVERVIEW_API,
} as const;

export async function fetchLibrariesDirectory(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<unknown[]>> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs ? `${SUPERADMIN_LIBRARIES_OVERVIEW_API.list}?${qs}` : SUPERADMIN_LIBRARIES_OVERVIEW_API.list;
  const res = await apiFetch<unknown[]>(url, { method: 'GET' });
  if (res.success && Array.isArray(res.data)) {
    const parsed = LibraryDirectoryRowResponseSchema.array().safeParse(res.data);
    if (parsed.success) {
      return { ...res, data: parsed.data };
    }
  }
  return res;
}

export async function fetchLibraryPlans(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<unknown[]>> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined && v !== '')
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs ? `${SUPERADMIN_LIBRARIES_OVERVIEW_API.plans}?${qs}` : SUPERADMIN_LIBRARIES_OVERVIEW_API.plans;
  return apiFetch<unknown[]>(url, { method: 'GET' });
}

export async function fetchLibraryPlanOptions(): Promise<ApiResponse<unknown[]>> {
  return apiFetch<unknown[]>(SUPERADMIN_LIBRARIES_OVERVIEW_API.planOptions, { method: 'GET' });
}

export async function validateLibraryOnboardingPromotion(
  code: string,
  planId: string,
  billingCycle: 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY',
): Promise<ApiResponse<{ code: string; discountKind: 'PERCENT' | 'FIXED'; computedDiscountMinor: string; finalAmountMinor: string; effectiveDiscountPercent: number; currency: string }>> {
  return apiFetch<{ code: string; discountKind: 'PERCENT' | 'FIXED'; computedDiscountMinor: string; finalAmountMinor: string; effectiveDiscountPercent: number; currency: string }>(
    SUPERADMIN_LIBRARIES_OVERVIEW_API.validatePromotion(code, planId, billingCycle),
    { method: 'GET' },
  );
}

export async function fetchLibraryOrganization(libraryId: string): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.organization(libraryId), { method: 'GET' });
}

export async function createLibraryDirectoryEntry(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.create, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function updateLibraryDirectoryEntry(
  id: string,
  payload: Record<string, unknown>,
  idempotencyKey: string,
  ifMatchRevision: number,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.replace(id), {
    method: 'PUT',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey, 'If-Match': `"${ifMatchRevision}"` },
  });
}

export async function updateLibraryStatus(
  id: string,
  payload: Record<string, unknown>,
  idempotencyKey: string,
  ifMatchRevision: number,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.setStatus(id), {
    method: 'PUT',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey, 'If-Match': `"${ifMatchRevision}"` },
  });
}

export async function updateLibrarySettings(
  id: string,
  payload: Record<string, unknown>,
  idempotencyKey: string,
  ifMatchRevision: number,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.setSettings(id), {
    method: 'PUT',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey, 'If-Match': `"${ifMatchRevision}"` },
  });
}

export async function createLibraryAdminAccount(
  libraryId: string,
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.createAdminAccount(libraryId), {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function startLibraryImpersonation(
  libraryId: string,
  payload: { reason: string; ticketRef?: string },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.impersonate(libraryId), {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function deleteLibraryDirectoryEntry(
  id: string,
  idempotencyKey: string,
  ifMatchRevision?: number,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_LIBRARIES_OVERVIEW_API.delete(id), {
    method: 'DELETE',
    idempotencyKey,
    headers: {
      'Idempotency-Key': idempotencyKey,
      ...(typeof ifMatchRevision === 'number' ? { 'If-Match': `"${ifMatchRevision}"` } : {}),
    },
  });
}
