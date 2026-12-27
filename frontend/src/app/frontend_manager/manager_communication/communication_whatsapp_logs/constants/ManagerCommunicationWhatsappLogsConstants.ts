// RESPONSIBILITY: Stable constants, HTTP status codes, and verified DTO limits for WhatsApp delivery logs.

import { StatusCodes } from 'http-status-codes';

export const MANAGER_WHATSAPP_LOGS_HTTP_STATUS = {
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

export const MANAGER_WHATSAPP_LOGS_LIMITS = {
  STATUS_MAX: 32,
  SEARCH_MAX: 100,
  LIST_LIMIT_MAX: 100,
  DEBOUNCE_MS: 300,
} as const;

export const MANAGER_WHATSAPP_LOGS_PAGE_SIZES = [10, 25, 50] as const;
