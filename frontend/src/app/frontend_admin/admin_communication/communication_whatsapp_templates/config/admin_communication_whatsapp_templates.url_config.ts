// RESPONSIBILITY: Define canonical route and API endpoint constants for communication_whatsapp_templates.
export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES = {
  ROOT: '/admin/admin_communication/communication_whatsapp_templates',
} as const;

export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API = {
  LIST: '/api/v1/admin/communication/whatsapp/templates',
  CREATE: '/api/v1/admin/communication/whatsapp/templates',
  UPDATE: (id: string) => `/api/v1/admin/communication/whatsapp/templates/${encodeURIComponent(id)}`,
  DELETE: (id: string) => `/api/v1/admin/communication/whatsapp/templates/${encodeURIComponent(id)}`,
} as const;
