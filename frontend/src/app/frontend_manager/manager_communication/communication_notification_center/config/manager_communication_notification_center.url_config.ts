/** Canonical route ownership for manager communication notification center. */
export const MANAGER_COMMUNICATION_NOTIFICATION_CENTER_ROUTES = {
  root: '/frontend_manager/manager_communication/communication_notification_center',
  whatsappLogs: '/frontend_manager/manager_communication/communication_whatsapp_logs',
  whatsappTemplates: '/frontend_manager/manager_communication/communication_whatsapp_templates',
} as const;

export const MANAGER_COMMUNICATION_NOTIFICATION_CENTER_API = {
  LIST: '/api/v1/manager/communication/notifications' as const,
  SEND: '/api/v1/manager/communication/notifications' as const,
  MARK_READ: (id: string) => `/api/v1/manager/communication/notifications/${encodeURIComponent(id)}/read` as const,
  DISMISS: (id: string) => `/api/v1/manager/communication/notifications/${encodeURIComponent(id)}` as const,
  CLEAR_ALL: '/api/v1/manager/communication/notifications/clear-all' as const,
  MEMBERS_DIRECTORY: '/api/v1/manager/communication/notifications/member-options' as const,
  QUICK_TEMPLATES: '/api/v1/manager/communication/notifications/quick-templates' as const,
} as const;
