// RESPONSIBILITY: Leaf-local object envelope unwrapping and session scope reader for settings_general.
import { getCurrentUser } from '@/lib/auth';
import type { SettingsGeneralQueryScope } from '@/app/frontend_superadmin/superadmin_settings/settings_general/api/superadmin_settings_general.query_keys';

export function readSettingsGeneralScope(): SettingsGeneralQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function extractSettingsGeneralObject<T extends Record<string, unknown> = Record<string, unknown>>(payload: unknown): T | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const inner = root.data as Record<string, unknown>;
    if (inner.data && typeof inner.data === 'object' && !Array.isArray(inner.data)) return inner.data as T;
    return inner as T;
  }
  return root as T;
}
