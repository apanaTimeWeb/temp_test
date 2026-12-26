// RESPONSIBILITY: Template variables, character limits, HTTP status, and structural skeleton constants owned by communication_whatsapp_templates.
import { StatusCodes } from 'http-status-codes';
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
  OK: StatusCodes.OK,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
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
