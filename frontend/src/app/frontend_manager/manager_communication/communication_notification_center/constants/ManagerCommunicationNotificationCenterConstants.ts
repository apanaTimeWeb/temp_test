// RESPONSIBILITY: Stable constants, HTTP status codes, and verified backend DTO limits for notification center.

export const MANAGER_NOTIFICATION_CENTER_HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
} as const;

export const MANAGER_NOTIFICATION_CENTER_LIMITS = {
  RECIPIENT_MAX: 160,
  TYPE_MAX: 64,
  MESSAGE_MAX: 2000,
  SEARCH_MAX: 100,
  LIST_LIMIT_MAX: 100,
  DEBOUNCE_MS: 300,
  FLYER_FIELD_MAX: 100,
  FLYER_BODY_MAX: 1000,
} as const;

export const MANAGER_NOTIFICATION_CHANNELS = ['WhatsApp', 'SMS', 'Email'] as const;

export const MANAGER_NOTIFICATION_TYPES = [
  'Due reminder',
  'Overdue reminder',
  'Reservation ready',
  'Membership expiry reminder',
  'Manual member notification',
] as const;

export const MANAGER_NOTIFICATION_HISTORY_TYPE_FILTERS = [
  ...MANAGER_NOTIFICATION_TYPES,
  'Announcement',
] as const;

export const MANAGER_NOTIFICATION_PAGE_SIZES = [10, 25, 50] as const;
