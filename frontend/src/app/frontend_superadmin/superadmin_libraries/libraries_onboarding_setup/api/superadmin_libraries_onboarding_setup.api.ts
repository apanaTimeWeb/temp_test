// RESPONSIBILITY: Typed API client for libraries_onboarding_setup wired to backend /api/v1/superadmin/libraries/onboarding.
// FLOW: Feature caller -> superadmin_libraries_onboarding_setup.api.ts -> apiFetch -> backend OnboardingSetup controllers
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminObject } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/config/superadmin_libraries_onboarding_setup.url_config';
import { onboardingStateResponseSchema } from '@/app/frontend_superadmin/superadmin_libraries/libraries_onboarding_setup/schemas/SuperadminLibrariesOnboardingSetupSchema';

export const SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_LIBRARIES_ONBOARDING_SETUP',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API,
} as const;

export async function fetchOnboardingState(libraryId: string): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<ApiResponse<unknown>>(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API.getState(libraryId), { method: 'GET' });
  if (res.success) {
    const obj = extractSuperadminObject(res);
    if (obj) {
      const parsed = onboardingStateResponseSchema.safeParse(obj);
      if (parsed.success) {
        return { ...res, data: parsed.data };
      }
    }
  }
  return res;
}

export async function saveOnboardingStep(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<ApiResponse<unknown>>(SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_API.saveStep, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (res.success) {
    const obj = extractSuperadminObject(res);
    if (obj) {
      const parsed = onboardingStateResponseSchema.safeParse(obj);
      if (parsed.success) {
        return { ...res, data: parsed.data };
      }
    }
  }
  return res;
}
