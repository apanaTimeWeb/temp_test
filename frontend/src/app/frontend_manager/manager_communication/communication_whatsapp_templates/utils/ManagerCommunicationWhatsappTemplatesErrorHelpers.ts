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

const WA_TPL_ERROR_CODE_MAP: Readonly<Record<string, ManagerWhatsappTemplatesErrorKey>> = {
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  'MANAGER.WA_TPL.FORBIDDEN': 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  'MANAGER.WA_TPL.NOT_FOUND': 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  'MANAGER.WA_TPL.CONFLICT': 'CONFLICT',
  'IDEMPOTENCY.KEY_CONFLICT': 'CONFLICT',
  'IDEMPOTENCY.REQUEST_IN_PROGRESS': 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  'MANAGER.WA_TPL.DATABASE_UNAVAILABLE': 'SERVER_ERROR',
  'MANAGER.WA_TPL.TRANSACTION_FAILED': 'SERVER_ERROR',
};

export function resolveWhatsappTemplatesErrorKey(
  error: unknown,
  fallback: ManagerWhatsappTemplatesErrorKey = 'LOAD_FAILED',
): ManagerWhatsappTemplatesErrorKey {
  const errObj = error as { statusCode?: unknown; errorCode?: unknown } | null | undefined;
  const statusCode = error instanceof WhatsappTemplatesRequestError ? error.statusCode : typeof errObj?.statusCode === 'number' ? errObj.statusCode : undefined;
  const code = (error instanceof WhatsappTemplatesRequestError ? error.errorCode : typeof errObj?.errorCode === 'string' ? errObj.errorCode : '').toUpperCase();
  if (code && code in WA_TPL_ERROR_CODE_MAP) return WA_TPL_ERROR_CODE_MAP[code];
  const S = MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS;
  if (statusCode === S.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === S.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === S.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === S.CONFLICT) return 'CONFLICT';
  if (statusCode === S.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (typeof statusCode === 'number' && statusCode >= S.INTERNAL_SERVER_ERROR) return 'SERVER_ERROR';
  return fallback;
}

export function maskTemplatePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}
