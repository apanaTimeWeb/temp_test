// RESPONSIBILITY: Feature-owned template variable tokens, HTTP status codes, and DTO limits.

import { StatusCodes } from 'http-status-codes';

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
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  CONFLICT: StatusCodes.CONFLICT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  BAD_GATEWAY: StatusCodes.BAD_GATEWAY,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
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
