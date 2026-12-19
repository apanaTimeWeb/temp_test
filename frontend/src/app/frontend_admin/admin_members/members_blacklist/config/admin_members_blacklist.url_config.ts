/**
 * Canonical browser route and backend API contracts for admin_members/members_blacklist.
 * Verified 1:1 against admin-members-blacklist-{query,command}.controller.ts.
 * Rule 11: exports strictly ADMIN_MEMBERS_BLACKLIST_ROUTES and ADMIN_MEMBERS_BLACKLIST_API only.
 */
export const ADMIN_MEMBERS_BLACKLIST_ROUTES = {
  ROOT: '/admin/admin_members/members_blacklist',
  DETAIL: null as ((id: string) => string) | null,
} as const;

export const ADMIN_MEMBERS_BLACKLIST_API = {
  LIST: '/api/v1/admin/members/blacklist',
  DETAIL: (id: string): string => `/api/v1/admin/members/blacklist/${encodeURIComponent(id)}`,
  REVOKE: (id: string): string => `/api/v1/admin/members/blacklist/${encodeURIComponent(id)}/revoke`,
} as const;
