// RESPONSIBILITY: Leaf-local API array extractor and session scope helper (Strict WET isolation).
import { getCurrentUser } from '@/lib/auth';
import type { NotificationCenterQueryScope } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/api/superadmin_communication_notification_center.query_keys';

export function readNotificationCenterScope(): NotificationCenterQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function extractNotificationCenterArray<T = unknown>(payload: unknown): T[] | null {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== 'object') return null;
  const root = payload as Record<string, unknown>;
  if (Array.isArray(root.data)) return root.data as T[];
  if (Array.isArray(root.items)) return root.items as T[];
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const inner = root.data as Record<string, unknown>;
    if (Array.isArray(inner.data)) return inner.data as T[];
    if (Array.isArray(inner.items)) return inner.items as T[];
  }
  return null;
}
