// DATA FLOW: PublicAuthResetPasswordPage -> usePublicAuthPasswordResetMutation -> resetPublicAuthPassword -> apiFetch
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { PUBLIC_AUTH_PASSWORD_RESET_API } from '@/app/public_auth/auth_password_reset/config/public_auth_password_reset_url_config';
import { requirePublicAuthPasswordResetEndpointPath } from '@/app/public_auth/auth_password_reset/utils/PublicAuthPasswordResetUrlGuard';
import type {
  PublicAuthPasswordResetApiEnvelope,
  PublicAuthPasswordResetRequest,
  PublicAuthPasswordResetValidationError,
} from '@/app/public_auth/auth_password_reset/types/PublicAuthPasswordResetApiTypes';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const RESET_ERROR_CODES = {
  OTP_INVALID_OR_EXPIRED: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
  OTP_ATTEMPTS_EXCEEDED: 'AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED',
  IDEMPOTENCY_CONFLICT: 'AUTH.PASSWORD_RESET.IDEMPOTENCY_CONFLICT',
  DATABASE_UNAVAILABLE: 'AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE',
  RATE_LIMITED_FILTER: 'RATE_LIMIT.REQUEST.EXCEEDED',
  RATE_LIMITED_LEGACY: 'RATE_LIMIT.TOO_MANY_REQUESTS',
} as const;

const resetDataSchema = z.object({
  userId: z.string(),
  sessionsRevoked: z.boolean(),
  idempotencyKey: z.string().nullable(),
});

const validationErrorItemSchema = z.object({ field: z.string(), message: z.string() });

const authApiEnvelopeSchema = z.discriminatedUnion('success', [
  z.object({
    success: z.literal(true),
    message: z.string(),
    data: resetDataSchema.nullable(),
    requestId: z.string().optional(),
    statusCode: z.number().optional(),
  }).passthrough(),
  z.object({
    success: z.literal(false),
    message: z.string(),
    data: z.null(),
    error: z.string().optional(),
    errorCode: z.string().optional(),
    statusCode: z.number().optional(),
    requestId: z.string().optional(),
    validationErrors: z.array(validationErrorItemSchema).optional(),
  }).passthrough(),
]);

/** Safe internal classification; server prose is not trusted as user-facing copy. */
export type PublicAuthPasswordResetApiErrorCode = 'CONFIGURATION' | 'CONNECTION' | 'UNEXPECTED_RESPONSE' | 'REQUEST_REJECTED';

/** Localized, user-safe copy supplied by the owning form. */
export interface PublicAuthPasswordResetApiErrorMessages {
  configuration: string;
  connection: string;
  requestFailed: string;
  unexpected: string;
  otpInvalidOrExpired?: string;
  otpAttemptsExceeded?: string;
  idempotencyConflict?: string;
  databaseUnavailable?: string;
  rateLimited?: string;
}

/** Typed API failure with filtered field details, HTTP status, and structured server errorCode (never raw prose). */
export class PublicAuthPasswordResetApiError extends Error {
  readonly validationErrors: readonly PublicAuthPasswordResetValidationError[];

  constructor(
    message: string,
    readonly code: PublicAuthPasswordResetApiErrorCode,
    validationErrors: readonly PublicAuthPasswordResetValidationError[] = [],
    readonly errorCode?: string,
    readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'PublicAuthPasswordResetApiError';
    this.validationErrors = validationErrors.filter(
      (item) => typeof item.field === 'string' && item.field.trim().length > 0 && typeof item.message === 'string' && item.message.trim().length > 0,
    );
  }
}

/** Map transport status and structured errorCodes to localized safe copy; never display raw server messages. */
export function getPublicAuthPasswordResetApiErrorMessage(error: unknown, messages: PublicAuthPasswordResetApiErrorMessages): string {
  if (!(error instanceof PublicAuthPasswordResetApiError)) return messages.unexpected;
  if (error.code === 'CONFIGURATION') return messages.configuration;
  if (error.code === 'CONNECTION') return messages.connection;
  if (error.code === 'UNEXPECTED_RESPONSE') return messages.unexpected;
  if (error.code === 'REQUEST_REJECTED') {
    if (error.errorCode === RESET_ERROR_CODES.OTP_INVALID_OR_EXPIRED && messages.otpInvalidOrExpired) return messages.otpInvalidOrExpired;
    if (error.errorCode === RESET_ERROR_CODES.OTP_ATTEMPTS_EXCEEDED && messages.otpAttemptsExceeded) return messages.otpAttemptsExceeded;
    if (error.errorCode === RESET_ERROR_CODES.IDEMPOTENCY_CONFLICT && messages.idempotencyConflict) return messages.idempotencyConflict;
    if ((error.errorCode === RESET_ERROR_CODES.DATABASE_UNAVAILABLE || error.statusCode === StatusCodes.SERVICE_UNAVAILABLE) && messages.databaseUnavailable) {
      return messages.databaseUnavailable;
    }
    if ((error.errorCode === RESET_ERROR_CODES.RATE_LIMITED_FILTER || error.errorCode === RESET_ERROR_CODES.RATE_LIMITED_LEGACY || error.statusCode === StatusCodes.TOO_MANY_REQUESTS) && messages.rateLimited) {
      return messages.rateLimited;
    }
    return messages.requestFailed;
  }
  return messages.unexpected;
}

/**
 * Submits POST /api/auth/reset-password with { otp, newPassword } and strict UUIDv4 Idempotency-Key.
 * Uses host apiFetch (returns raw Response for /api/auth/* routes per src/lib/api.ts:110-126).
 */
export async function resetPublicAuthPassword(
  payload: PublicAuthPasswordResetRequest,
  idempotencyKey: string,
): Promise<PublicAuthPasswordResetApiEnvelope> {
  let path: string;
  try {
    path = requirePublicAuthPasswordResetEndpointPath(PUBLIC_AUTH_PASSWORD_RESET_API.resetPassword);
  } catch {
    throw new PublicAuthPasswordResetApiError('AUTH_ENDPOINT_CONFIGURATION_MISSING', 'CONFIGURATION');
  }

  const normalizedKey = typeof idempotencyKey === 'string' ? idempotencyKey.trim() : '';
  if (!UUID_V4_PATTERN.test(normalizedKey)) {
    throw new PublicAuthPasswordResetApiError('AUTH_REQUEST_KEY_INVALID', 'UNEXPECTED_RESPONSE');
  }

  let response: Response;
  try {
    response = await apiFetch(path, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': normalizedKey },
    });
  } catch {
    throw new PublicAuthPasswordResetApiError('AUTH_SERVICE_UNREACHABLE', 'CONNECTION');
  }

  let rawResponse: unknown;
  try {
    rawResponse = await response.json();
  } catch {
    throw new PublicAuthPasswordResetApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }

  const parsedResponse = authApiEnvelopeSchema.safeParse(rawResponse);
  if (!parsedResponse.success) {
    throw new PublicAuthPasswordResetApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }

  const envelope = parsedResponse.data;
  if (!response.ok || !envelope.success) {
    throw new PublicAuthPasswordResetApiError(
      'AUTH_REQUEST_REJECTED',
      'REQUEST_REJECTED',
      envelope.success ? [] : (envelope.validationErrors ?? []),
      envelope.success ? undefined : envelope.errorCode,
      envelope.success ? response.status : (envelope.statusCode ?? response.status),
    );
  }

  return envelope;
}
