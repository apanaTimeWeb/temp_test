// RESPONSIBILITY: Typed API client for libraries_profile_configuration wired to backend /api/v1/superadmin/libraries/profile.
// FLOW: Feature caller -> superadmin_libraries_profile_configuration.api.ts -> apiFetch -> backend LibraryProfile controllers
import { apiFetch, apiFetchBlob, type ApiResponse } from '@/lib/api';
import { extractProfileObject } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/utils/SuperadminLibrariesProfileConfigurationEnvelope';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API } from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/config/superadmin_libraries_profile_configuration.url_config';
import {
  LibraryProfileAvatarResponseSchema,
  LibraryProfilePasswordResponseSchema,
  LibraryProfileRecordSchema,
  type LibraryProfileRecord,
  type SuperadminSystemProfileFormValues,
} from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/schemas/SuperadminLibrariesProfileConfigurationSchema';

export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API,
} as const;

function parseProfileResponse(res: ApiResponse<unknown>): ApiResponse<LibraryProfileRecord> {
  if (!res.success) {
    return res as ApiResponse<LibraryProfileRecord>;
  }
  const obj = extractProfileObject(res);
  const parsed = LibraryProfileRecordSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Invalid profile response shape received from server.');
  }
  return {
    ...res,
    data: parsed.data,
  };
}

export async function fetchLibraryProfile(): Promise<ApiResponse<LibraryProfileRecord>> {
  const res = await apiFetch<unknown>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.getProfile, {
    method: 'GET',
  });
  return parseProfileResponse(res);
}

export async function updateLibraryProfile(
  payload: SuperadminSystemProfileFormValues,
  idempotencyKey: string,
): Promise<ApiResponse<LibraryProfileRecord>> {
  const res = await apiFetch<unknown>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.updateProfile, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  return parseProfileResponse(res);
}

export async function changeLibraryProfilePassword(
  payload: { currentPassword: string; newPassword: string },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.changePassword, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  const parsed = LibraryProfilePasswordResponseSchema.safeParse(res);
  if (res.success && !parsed.success) {
    throw new Error('Invalid password update response received from server.');
  }
  return res;
}

export async function revokeLibraryProfileSession(
  sessionId: string,
  idempotencyKey?: string,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.revokeSession(sessionId), {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? crypto.randomUUID(),
  });
  const parsed = LibraryProfilePasswordResponseSchema.safeParse(res);
  if (res.success && !parsed.success) {
    throw new Error('Invalid session revoke response received from server.');
  }
  return res;
}

export async function fetchLibraryProfileAvatarBlob(signal?: AbortSignal): Promise<Blob | null> {
  return apiFetchBlob(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.getAvatar, { signal });
}

export async function uploadLibraryProfileAvatar(file: File, idempotencyKey?: string): Promise<ApiResponse<unknown>> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await apiFetch<unknown>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.uploadAvatar, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? crypto.randomUUID(),
    body: formData,
  });
  const parsed = LibraryProfileAvatarResponseSchema.safeParse(res);
  if (res.success && !parsed.success) {
    throw new Error('Invalid avatar upload response received from server.');
  }
  return res;
}

export async function deleteLibraryProfileAvatar(idempotencyKey?: string): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API.deleteAvatar, {
    method: 'DELETE',
    idempotencyKey: idempotencyKey ?? crypto.randomUUID(),
  });
  const parsed = LibraryProfileAvatarResponseSchema.safeParse(res);
  if (res.success && !parsed.success) {
    throw new Error('Invalid avatar delete response received from server.');
  }
  return res;
}
