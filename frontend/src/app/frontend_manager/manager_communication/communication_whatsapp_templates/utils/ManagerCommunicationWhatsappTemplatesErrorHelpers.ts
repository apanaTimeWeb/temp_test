// RESPONSIBILITY: Safe localized error key mapping and phone masking for WhatsApp templates.

import { MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import type { ManagerWhatsappTemplatesErrorKey } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

export class WhatsappTemplatesRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly safeMessage?: string;

  constructor(statusCode: number, errorCode: string, safeMessage?: string) {
    super(errorCode);
    this.name = 'WhatsappTemplatesRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.safeMessage = safeMessage;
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

export function resolveWhatsappTemplatesErrorMessage(
  error: unknown,
  tErrors: (key: ManagerWhatsappTemplatesErrorKey) => string,
  fallback: ManagerWhatsappTemplatesErrorKey = 'LOAD_FAILED',
): string {
  const key = resolveWhatsappTemplatesErrorKey(error, fallback);
  const localizedFallback = tErrors(key);
  if (!(error instanceof WhatsappTemplatesRequestError)) return localizedFallback;
  const code = error.errorCode.toUpperCase();
  if (
    code === 'INVALID_RESPONSE_SCHEMA' ||
    code === 'NETWORK_ERROR' ||
    code === 'TIMEOUT' ||
    code === 'MANAGER.WA_TPL.DATABASE_UNAVAILABLE' ||
    code === 'MANAGER.WA_TPL.TRANSACTION_FAILED' ||
    error.statusCode === MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.UNAUTHORIZED ||
    error.statusCode < MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.BAD_REQUEST ||
    error.statusCode >= MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return localizedFallback;
  }
  return resolveSafeApiErrorMessage(error.safeMessage, error.statusCode, localizedFallback);
}

export function maskTemplatePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}
