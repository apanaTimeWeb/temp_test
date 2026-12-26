/**
 * Canonical browser route and backend API contracts for admin_members/members_directory.
 * Verified 1:1 against admin-members-directory-{query,command}.controller.ts.
 * Rule 11: exports strictly ADMIN_MEMBERS_DIRECTORY_ROUTES and ADMIN_MEMBERS_DIRECTORY_API only.
 */
export const ADMIN_MEMBERS_DIRECTORY_ROUTES = {
  ROOT: '/admin/admin_members/members_directory',
  DETAIL: (_id: string): null => null,
} as const;

export const ADMIN_MEMBERS_DIRECTORY_API = {
  LIST: '/api/v1/admin/members',
  OPTIONS: '/api/v1/admin/members/options',
  METADATA_OPTIONS: '/api/v1/admin/members/metadata-options',
  METADATA_OPTION_DELETE: (id: string) => `/api/v1/admin/members/metadata-options/${encodeURIComponent(id)}` as const,
  RENEWAL_REMINDERS: '/api/v1/admin/members/renewal-reminders',
  MEMBER_RENEWAL_REMINDER: (id: string) => `/api/v1/admin/members/${encodeURIComponent(id)}/renewal-reminders` as const,
  DETAIL: (id: string) => `/api/v1/admin/members/${encodeURIComponent(id)}` as const,
  LEDGER: (id: string) => `/api/v1/admin/members/${encodeURIComponent(id)}/ledger` as const,
  WAIVERS: (id: string) => `/api/v1/admin/members/${encodeURIComponent(id)}/waivers` as const,
} as const;
