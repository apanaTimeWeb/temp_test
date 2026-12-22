// RESPONSIBILITY: Define the typed API/query boundary for system audit logs; it does not invent host endpoints or backend guarantees.
// FLOW: Feature caller -> superadmin_system/system_audit_logs/api/superadmin_audit_logs.query_keys.ts -> canonical URL contract and host transport boundary -> typed result/error handling; live transport is supplied by the host.
/**
 * Canonical query-key namespace for the audit_logs leaf.
 * @remarks The root key scopes this leaf's server-state cache without asserting an API endpoint or backend contract.
 */
export const SUPERADMIN_AUDIT_LOGS_QUERY_KEYS = {
  /** Prefix for every query owned by this leaf. */
  all: ['superadmin', 'superadmin_system', 'audit_logs'] as const,
  /** Prefix for list queries owned by this leaf. */
  lists: () => [...SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.all, 'list'] as const,
  /** Key for a list query with typed, serializable filter values. */
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.lists(), filters] as const,
  /** Session-scoped prefix for list queries owned by this leaf (Rule 18). */
  scopedLists: (scope: string) => [...SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.all, scope, 'list'] as const,
  /** Session-scoped key for a list query with typed, serializable filter values (Rule 18). */
  scopedList: (scope: string, filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.scopedLists(scope), filters] as const,
  /** Prefix for detail queries owned by this leaf. */
  details: () => [...SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.all, 'detail'] as const,
  /** Key for a detail query for a stable record identifier. */
  detail: (id: string) => [...SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.details(), id] as const,
} as const;
