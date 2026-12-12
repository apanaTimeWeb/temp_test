// RESPONSIBILITY: Define canonical route and API endpoint constants for communication_whatsapp_templates.
import { ADMIN_ROUTES } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_constants/AdminApplicationRoutes';

export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES = {
  ROOT: ADMIN_ROUTES.COMMUNICATION_WHATSAPP_TEMPLATES,
} as const;

export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API = {
  LIST: '/api/v1/admin/communication/whatsapp/templates',
  CREATE: '/api/v1/admin/communication/whatsapp/templates',
  UPDATE: (id: string) => `/api/v1/admin/communication/whatsapp/templates/${encodeURIComponent(id)}`,
} as const;
