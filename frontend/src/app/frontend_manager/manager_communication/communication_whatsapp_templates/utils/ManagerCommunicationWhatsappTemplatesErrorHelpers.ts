// RESPONSIBILITY: Safe localized error key mapping and phone masking for WhatsApp templates.

import { MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import type { ManagerWhatsappTemplatesErrorKey } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';

export class WhatsappTemplatesRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;

  constructor(statusCode: number, errorCode: string) {
    super(errorCode);
    this.name = 'WhatsappTemplatesRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function resolveWhatsappTemplatesErrorKey(
  error: unknown,
  fallback: ManagerWhatsappTemplatesErrorKey = 'LOAD_FAILED',
): ManagerWhatsappTemplatesErrorKey {
  const statusCode =
    error instanceof WhatsappTemplatesRequestError
      ? error.statusCode
      : typeof (error as { statusCode?: unknown })?.statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : undefined;
  const code =
    error instanceof WhatsappTemplatesRequestError
      ? error.errorCode
      : typeof (error as { errorCode?: unknown })?.errorCode === 'string'
        ? (error as { errorCode: string }).errorCode
        : undefined;

  if (code === 'INVALID_RESPONSE_SCHEMA') return 'INVALID_RESPONSE_SCHEMA';
  if (statusCode === MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.CONFLICT) return 'CONFLICT';
  if (statusCode === MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (
    typeof statusCode === 'number' &&
    statusCode >= MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return 'SERVER_ERROR';
  }
  return fallback;
}

export function maskTemplatePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}
