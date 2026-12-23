// RESPONSIBILITY: Session-scoped query-key namespace for support_tickets.
export interface SupportTicketsQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_support', 'support_tickets'] as const;
const scopeParts = (s: SupportTicketsQueryScope) => [s.tenantId ?? 'platform', s.branchId ?? 'all', s.userId ?? 'anon'] as const;

export const SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (s: SupportTicketsQueryScope) => [...BASE, ...scopeParts(s)] as const,
  scopedLists: (s: SupportTicketsQueryScope) => [...BASE, ...scopeParts(s), 'list'] as const,
  scopedList: (s: SupportTicketsQueryScope, filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...BASE, ...scopeParts(s), 'list', filters] as const,
  scopedDetail: (s: SupportTicketsQueryScope, id: string) => [...BASE, ...scopeParts(s), 'detail', id] as const,
  scopedLibraries: (s: SupportTicketsQueryScope) => [...BASE, ...scopeParts(s), 'libraries'] as const,
  scopedAgents: (s: SupportTicketsQueryScope) => [...BASE, ...scopeParts(s), 'agents'] as const,
} as const;
