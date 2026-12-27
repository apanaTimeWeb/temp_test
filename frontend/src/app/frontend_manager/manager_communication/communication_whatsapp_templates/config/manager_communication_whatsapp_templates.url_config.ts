/** URL ownership for manager WhatsApp template screen. */
export const MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES = {
  root: '/frontend_manager/manager_communication/communication_whatsapp_templates',
  notificationCenter: '/frontend_manager/manager_communication/communication_notification_center',
  whatsappLogs: '/frontend_manager/manager_communication/communication_whatsapp_logs',
} as const;

export const MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API = {
  LIST: '/api/v1/manager/communication/whatsapp-templates' as const,
  PREVIEW: (id: string) => `/api/v1/manager/communication/whatsapp-templates/${encodeURIComponent(id)}/preview` as const,
  UPDATE: (id: string) => `/api/v1/manager/communication/whatsapp-templates/${encodeURIComponent(id)}` as const,
  RESET_DEFAULT: (id: string) => `/api/v1/manager/communication/whatsapp-templates/${encodeURIComponent(id)}/reset-default` as const,
  TEST: (id: string) => `/api/v1/manager/communication/whatsapp-templates/${encodeURIComponent(id)}/test` as const,
} as const;
