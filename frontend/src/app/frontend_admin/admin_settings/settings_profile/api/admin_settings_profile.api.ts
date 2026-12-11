// RESPONSIBILITY: Typed API boundary for admin_settings/settings_profile password and profile mutations.
// FLOW: AdminSettingsProfilePasswordForm -> admin_settings_profile.api.ts -> apiFetch -> backend AdminSettingsProfileCommandController
import { apiFetch, type ApiResponse } from '@/lib/api';
import { ADMIN_SETTINGS_PROFILE_API } from '@/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config';
import type { AdminProfilePasswordFormValues } from '@/app/frontend_admin/admin_settings/settings_profile/schemas/AdminSettingsProfileSchema';

export interface AdminProfilePasswordUpdateResult {
  readonly updated: boolean;
  readonly mustChangePassword: boolean;
}

/**
 * Updates the authenticated admin user's password and clears any temporary-password flag.
 */
export async function updateAdminSettingsProfilePassword(
  payload: AdminProfilePasswordFormValues,
  idempotencyKey: string,
): Promise<ApiResponse<AdminProfilePasswordUpdateResult>> {
  return apiFetch<ApiResponse<AdminProfilePasswordUpdateResult>>(ADMIN_SETTINGS_PROFILE_API.CHANGE_PASSWORD, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  }) as unknown as Promise<ApiResponse<AdminProfilePasswordUpdateResult>>;
}
