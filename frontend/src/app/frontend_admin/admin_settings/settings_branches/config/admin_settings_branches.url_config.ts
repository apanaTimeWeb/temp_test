export const ADMIN_SETTINGS_BRANCHES_ROUTES = {
  ROOT: '/admin/admin_settings/settings_branches',
} as const;

export const ADMIN_SETTINGS_BRANCHES_API = {
  LIST: '/api/v1/admin/settings/branches',
  QUOTA: '/api/v1/admin/settings/branches/quota',
  MANAGER_OPTIONS: '/api/v1/admin/settings/branches/manager-options',
  BY_ID: (branchId: string) => `/api/v1/admin/settings/branches/${encodeURIComponent(branchId)}`,
} as const;
