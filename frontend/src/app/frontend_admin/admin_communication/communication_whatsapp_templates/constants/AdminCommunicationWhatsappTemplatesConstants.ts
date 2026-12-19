// RESPONSIBILITY: Template variables, character limits, HTTP status, and structural skeleton constants owned by communication_whatsapp_templates.
export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_VARIABLES = [
  '{name}',
  '{amount}',
  '{duedate}',
  '{planname}',
  '{libraryname}',
  '{phone}',
  '{seat}',
] as const;

export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS = 1024;

export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_HTTP_STATUS = {
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_KPIS = [
  'wa-tmpl-skel-kpi-1',
  'wa-tmpl-skel-kpi-2',
  'wa-tmpl-skel-kpi-3',
] as const;

export const ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_SKELETON_CARDS = [
  'wa-tmpl-skel-card-1',
  'wa-tmpl-skel-card-2',
  'wa-tmpl-skel-card-3',
  'wa-tmpl-skel-card-4',
] as const;
