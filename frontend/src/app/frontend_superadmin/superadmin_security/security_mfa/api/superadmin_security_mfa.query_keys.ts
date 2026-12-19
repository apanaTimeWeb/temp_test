// RESPONSIBILITY: Define the typed API/query boundary for security mfa; it does not invent host endpoints or backend guarantees.
// FLOW: Feature caller -> superadmin_security/security_mfa/api/superadmin_security_mfa.query_keys.ts -> canonical URL contract and host transport boundary -> typed result/error handling; live transport is supplied by the host.
/**
 * Canonical query-key namespace for the security_mfa leaf.
 * @remarks The root key scopes this leaf's server-state cache without asserting an API endpoint or backend contract.
 */
export const SUPERADMIN_SECURITY_MFA_QUERY_KEYS = {
  /** Prefix for every query owned by this leaf. */
  all: ['superadmin', 'superadmin_security', 'security_mfa'] as const,
  /** Prefix for list queries owned by this leaf. */
  lists: () => [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.all, 'list'] as const,
  /** Key for a list query with typed, serializable filter values. */
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.lists(), filters] as const,
  /** Prefix for detail queries owned by this leaf. */
  details: () => [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.all, 'detail'] as const,
  /** Key for a detail query for a stable record identifier. */
  detail: (id: string) => [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.details(), id] as const,
  /** Session-scoped MFA policy query key (Rule 18). */
  scopedPolicy: (scope: string) => [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.all, scope, 'policy'] as const,
  /** Session-scoped MFA recovery codes query key (Rule 18). */
  scopedRecoveryCodes: (scope: string) => [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.all, scope, 'recovery-codes'] as const,
  /** Session-scoped prefix for MFA enrollments queries (Rule 18). */
  scopedEnrollmentsAll: (scope: string) => [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.all, scope, 'enrollments'] as const,
  /** Session-scoped MFA enrollments query key (Rule 18). */
  scopedEnrollments: (scope: string, filters: Readonly<Record<string, string | number | undefined>>) =>
    [...SUPERADMIN_SECURITY_MFA_QUERY_KEYS.scopedEnrollmentsAll(scope), filters] as const,
} as const;
