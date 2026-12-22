// RESPONSIBILITY: Leaf-local object envelope unwrapping, session scope reader, and hex helpers for settings_branding.
import { getCurrentUser } from '@/lib/auth';
import type { SettingsBrandingQueryScope } from '@/app/frontend_superadmin/superadmin_settings/settings_branding/api/superadmin_settings_branding.query_keys';

export const BRANDING_FALLBACK_PRIMARY_HEX = '#4f46e5';
export const BRANDING_FALLBACK_ACCENT_HEX = '#0ea5e9';

export function readBrandingSessionScope(): SettingsBrandingQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function extractBrandingObject(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const inner = root.data as Record<string, unknown>;
    if (inner.data && typeof inner.data === 'object' && !Array.isArray(inner.data)) return inner.data as Record<string, unknown>;
    return inner;
  }
  return root;
}

export function readBrandingCssToken(token: string): string {
  return typeof window === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(token).trim();
}

export function normalizeBrandingHexColor(value?: string | null): string | null {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : null;
}
