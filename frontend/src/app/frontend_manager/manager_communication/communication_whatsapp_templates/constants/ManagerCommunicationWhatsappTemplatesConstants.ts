// RESPONSIBILITY: Feature-owned template variable tokens, HTTP status codes, and DTO limits.

export const MANAGER_COMMUNICATION_TEMPLATE_VARIABLES = [
  '{name}',
  '{amount}',
  '{duedate}',
  '{planname}',
  '{libraryname}',
  '{phone}',
  '{seat}',
] as const;

export const MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
} as const;

export const MANAGER_WHATSAPP_TEMPLATES_LIMITS = {
  BODY_MAX: 1024,
  TITLE_MAX: 120,
  CATEGORY_MAX: 64,
  SEARCH_MAX: 100,
  LIST_LIMIT_MAX: 100,
  CUSTOM_FIELD_MAX: 100,
  PHONE_LEN: 10,
} as const;

export const MANAGER_WHATSAPP_TEMPLATES_PHONE_REGEX = /^[6-9]\d{9}$/;
