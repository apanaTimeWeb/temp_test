// RESPONSIBILITY: Session-scoped query key factory for Superadmin Notification & Communication Center.
export interface NotificationCenterQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_communication', 'communication_notification_center'] as const;
const scopeParts = (s: NotificationCenterQueryScope) => [s.tenantId ?? 'platform', s.branchId ?? 'all', s.userId ?? 'anon'] as const;

export const SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  templates: () => [...BASE, 'templates'] as const,
  template: (id: string) => [...BASE, 'templates', id] as const,
  usage: () => [...BASE, 'usage'] as const,
  accounts: () => [...BASE, 'accounts'] as const,
  wallets: () => [...BASE, 'wallets'] as const,
  scopedAll: (s: NotificationCenterQueryScope) => [...BASE, ...scopeParts(s)] as const,
  scopedLists: (s: NotificationCenterQueryScope) => [...BASE, ...scopeParts(s), 'list'] as const,
  scopedList: (s: NotificationCenterQueryScope, filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...BASE, ...scopeParts(s), 'list', filters] as const,
  scopedTemplates: (s: NotificationCenterQueryScope) => [...BASE, ...scopeParts(s), 'templates'] as const,
  scopedUsage: (s: NotificationCenterQueryScope) => [...BASE, ...scopeParts(s), 'usage'] as const,
  scopedAccounts: (s: NotificationCenterQueryScope) => [...BASE, ...scopeParts(s), 'accounts'] as const,
  scopedWallets: (s: NotificationCenterQueryScope) => [...BASE, ...scopeParts(s), 'wallets'] as const,
} as const;
