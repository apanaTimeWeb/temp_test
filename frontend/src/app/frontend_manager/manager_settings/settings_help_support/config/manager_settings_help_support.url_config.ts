/** Canonical route/API contract for manager help and support. */
export const MANAGER_SETTINGS_HELP_SUPPORT_ROUTES = {
  root: '/frontend_manager/manager_settings/settings_help_support',
} as const;

export const MANAGER_SETTINGS_HELP_SUPPORT_API = {
  LIST_TICKETS: '/api/v1/manager/settings/help-support/tickets' as const,
  CREATE_TICKET: '/api/v1/manager/settings/help-support/tickets' as const,
  DETAIL_TICKET: (id: string) => `/api/v1/manager/settings/help-support/tickets/${encodeURIComponent(id)}` as const,
  REPLY_TICKET: (id: string) => `/api/v1/manager/settings/help-support/tickets/${encodeURIComponent(id)}/reply` as const,
  UPDATE_STATUS: (id: string) => `/api/v1/manager/settings/help-support/tickets/${encodeURIComponent(id)}/status` as const,
  UPLOAD_ATTACHMENT: (id: string) => `/api/v1/manager/settings/help-support/tickets/${encodeURIComponent(id)}/attachment` as const,
  DOWNLOAD_ATTACHMENT: (id: string) => `/api/v1/manager/settings/help-support/tickets/${encodeURIComponent(id)}/attachment` as const,
  ANNOUNCEMENTS: '/api/v1/manager/settings/help-support/announcements' as const,
  SYSTEM_STATUS: '/api/v1/manager/settings/help-support/system-status' as const,
} as const;
