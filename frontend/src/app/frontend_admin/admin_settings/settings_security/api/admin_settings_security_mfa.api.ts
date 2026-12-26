import { ADMIN_SETTINGS_SECURITY_API } from '@/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.url_config';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

// RESPONSIBILITY: Typed API client for admin MFA TOTP status, setup, verify, and disable endpoints.
// FLOW: AdminSettingsSecurityMfaPanel -> this module -> apiFetch -> /api/v1/admin/settings/security/mfa/*.

export interface AdminSecurityMfaStatus {
  enabled: boolean;
  enrolledAt: string | null;
  keyConfigured: boolean;
}

export interface AdminSecurityMfaSetupData {
  otpauthUri: string;
  secretMasked: string;
  manualEntryKey: string;
}

export async function fetchAdminSecurityMfaStatus(): Promise<ApiResponse<AdminSecurityMfaStatus>> {
  return apiFetch<ApiResponse<AdminSecurityMfaStatus>>(ADMIN_SETTINGS_SECURITY_API.MFA_STATUS, {
    method: 'GET',
  });
}

export async function setupAdminSecurityMfa(
  idempotencyKey: string,
): Promise<ApiResponse<AdminSecurityMfaSetupData>> {
  return apiFetch<ApiResponse<AdminSecurityMfaSetupData>>(ADMIN_SETTINGS_SECURITY_API.MFA_SETUP, {
    method: 'POST',
    idempotencyKey,
  });
}

export async function verifyAdminSecurityMfa(
  code: string,
  idempotencyKey: string,
): Promise<ApiResponse<Partial<AdminSecurityMfaStatus> | null>> {
  return apiFetch<ApiResponse<Partial<AdminSecurityMfaStatus> | null>>(
    ADMIN_SETTINGS_SECURITY_API.MFA_VERIFY,
    {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify({ code }),
    },
  );
}

export async function disableAdminSecurityMfa(
  code: string,
  idempotencyKey: string,
): Promise<ApiResponse<Partial<AdminSecurityMfaStatus> | null>> {
  return apiFetch<ApiResponse<Partial<AdminSecurityMfaStatus> | null>>(
    ADMIN_SETTINGS_SECURITY_API.MFA_DISABLE,
    {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify({ code }),
    },
  );
}
