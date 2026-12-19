// RESPONSIBILITY: Define the typed API/query boundary for security overview; it does not invent host endpoints or backend guarantees.
// FLOW: Feature caller -> superadmin_security/security_overview/api/superadmin_security_overview.query_keys.ts -> canonical URL contract and host transport boundary -> typed result/error handling; live transport is supplied by the host.
/**
 * Canonical query-key namespace for the security_overview leaf.
 * @remarks The root key scopes this leaf's server-state cache without asserting an API endpoint or backend contract.
 */
export const SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS = {
  /** Prefix for every query owned by this leaf. */
  all: ['superadmin', 'superadmin_security', 'security_overview'] as const,
  /** Prefix for list queries owned by this leaf. */
  lists: () => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all, 'list'] as const,
  /** Key for a list query with typed, serializable filter values. */
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.lists(), filters] as const,
  /** Prefix for detail queries owned by this leaf. */
  details: () => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all, 'detail'] as const,
  /** Key for a detail query for a stable record identifier. */
  detail: (id: string) => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.details(), id] as const,
  /** Key for registered libraries used by the tenant isolation monitor. */
  libraries: () => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all, 'libraries'] as const,
  /** Key for directory admin accounts used by audited governance impersonation. */
  admins: () => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all, 'admins'] as const,
  /** Session-scoped posture query key (Rule 18). */
  scopedPosture: (scope: string) => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all, scope, 'posture'] as const,
  /** Session-scoped libraries query key (Rule 18). */
  scopedLibraries: (scope: string) => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all, scope, 'libraries'] as const,
  /** Session-scoped admins query key (Rule 18). */
  scopedAdmins: (scope: string) => [...SUPERADMIN_SECURITY_OVERVIEW_QUERY_KEYS.all, scope, 'admins'] as const,
} as const;
