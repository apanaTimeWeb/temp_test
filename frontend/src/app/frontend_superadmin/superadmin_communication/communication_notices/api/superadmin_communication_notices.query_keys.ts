// RESPONSIBILITY: Session-scoped query-key registry for communication notices.
export interface NoticesQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_communication', 'communication_notices'] as const;
const scopeParts = (s: NoticesQueryScope) => [s.tenantId ?? 'platform', s.branchId ?? 'all', s.userId ?? 'anon'] as const;

export const SUPERADMIN_COMMUNICATION_NOTICES_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (s: NoticesQueryScope) => [...BASE, ...scopeParts(s)] as const,
  scopedLists: (s: NoticesQueryScope) => [...BASE, ...scopeParts(s), 'list'] as const,
  scopedDetail: (s: NoticesQueryScope, id: string) => [...BASE, ...scopeParts(s), 'detail', id] as const,
} as const;
