// DATA FLOW: PublicAuthRegistrationPage -> usePublicAuthRegistrationMutation -> createPublicAuthRegistration -> apiFetch
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { PUBLIC_AUTH_REGISTRATION_API } from '@/app/public_auth/auth_account_registration/config/public_auth_registration_url_config';
import { requirePublicAuthRegistrationEndpointPath } from '@/app/public_auth/auth_account_registration/utils/PublicAuthRegistrationUrlGuard';
import type {
  PublicAuthRegistrationApiEnvelope,
  PublicAuthRegistrationRequest,
  PublicAuthRegistrationValidationError,
} from '@/app/public_auth/auth_account_registration/types/PublicAuthRegistrationApiTypes';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const REGISTRATION_ERROR_CODES = {
  EMAIL_ALREADY_REGISTERED: 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED',
  PHONE_ALREADY_REGISTERED: 'AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED',
  IDEMPOTENCY_CONFLICT: 'AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT',
  DATABASE_UNAVAILABLE: 'AUTH.REGISTRATION.DATABASE_UNAVAILABLE',
  RATE_LIMITED_FILTER: 'RATE_LIMIT.REQUEST.EXCEEDED',
  RATE_LIMITED_LEGACY: 'RATE_LIMIT.TOO_MANY_REQUESTS',
} as const;

const registrationDataSchema = z.object({
  registrationId: z.string(),
  userId: z.string(),
  ownerName: z.string(),
  libraryName: z.string(),
  email: z.string(),
  phone: z.string(),
  status: z.enum(['PENDING_WIZARD', 'COMPLETED', 'CANCELLED']),
  idempotencyKey: z.string(),
  createdAt: z.string(),
});

const validationErrorItemSchema = z.object({ field: z.string(), message: z.string() });

const authApiEnvelopeSchema = z.discriminatedUnion('success', [
  z.object({
    success: z.literal(true),
    message: z.string(),
    data: registrationDataSchema.nullable(),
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
export type PublicAuthRegistrationApiErrorCode = 'CONFIGURATION' | 'CONNECTION' | 'UNEXPECTED_RESPONSE' | 'REQUEST_REJECTED';

/** Localized, user-safe copy supplied by the owning form. */
export interface PublicAuthRegistrationApiErrorMessages {
  configuration: string;
  connection: string;
  requestFailed: string;
  unexpected: string;
  emailAlreadyRegistered?: string;
  phoneAlreadyRegistered?: string;
  idempotencyConflict?: string;
  databaseUnavailable?: string;
  rateLimited?: string;
}

/** Typed API failure with filtered field details, HTTP status, and structured server errorCode (never raw prose). */
export class PublicAuthRegistrationApiError extends Error {
  readonly validationErrors: readonly PublicAuthRegistrationValidationError[];

  constructor(
    message: string,
    readonly code: PublicAuthRegistrationApiErrorCode,
    validationErrors: readonly PublicAuthRegistrationValidationError[] = [],
    readonly errorCode?: string,
    readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'PublicAuthRegistrationApiError';
    this.validationErrors = validationErrors.filter(
      (item) => typeof item.field === 'string' && item.field.trim().length > 0 && typeof item.message === 'string' && item.message.trim().length > 0,
    );
  }
}

/** Map transport status and structured errorCodes to localized safe copy; never display raw server messages. */
export function getPublicAuthRegistrationApiErrorMessage(error: unknown, messages: PublicAuthRegistrationApiErrorMessages): string {
  if (!(error instanceof PublicAuthRegistrationApiError)) return messages.unexpected;
  if (error.code === 'CONFIGURATION') return messages.configuration;
  if (error.code === 'CONNECTION') return messages.connection;
  if (error.code === 'UNEXPECTED_RESPONSE') return messages.unexpected;
  if (error.code === 'REQUEST_REJECTED') {
    if (error.errorCode === REGISTRATION_ERROR_CODES.EMAIL_ALREADY_REGISTERED && messages.emailAlreadyRegistered) return messages.emailAlreadyRegistered;
    if (error.errorCode === REGISTRATION_ERROR_CODES.PHONE_ALREADY_REGISTERED && messages.phoneAlreadyRegistered) return messages.phoneAlreadyRegistered;
    if (error.errorCode === REGISTRATION_ERROR_CODES.IDEMPOTENCY_CONFLICT && messages.idempotencyConflict) return messages.idempotencyConflict;
    if ((error.errorCode === REGISTRATION_ERROR_CODES.DATABASE_UNAVAILABLE || error.statusCode === StatusCodes.SERVICE_UNAVAILABLE) && messages.databaseUnavailable) {
      return messages.databaseUnavailable;
    }
    if ((error.errorCode === REGISTRATION_ERROR_CODES.RATE_LIMITED_FILTER || error.errorCode === REGISTRATION_ERROR_CODES.RATE_LIMITED_LEGACY || error.statusCode === StatusCodes.TOO_MANY_REQUESTS) && messages.rateLimited) {
      return messages.rateLimited;
    }
    return messages.requestFailed;
  }
  return messages.unexpected;
}

/**
 * Submits POST /api/auth/signup with a strict UUIDv4 Idempotency-Key.
 * Uses host apiFetch (returns raw Response for /api/auth/* routes per src/lib/api.ts:110-126).
 */
export async function createPublicAuthRegistration(
  payload: PublicAuthRegistrationRequest,
  idempotencyKey: string,
): Promise<PublicAuthRegistrationApiEnvelope> {
  let path: string;
  try {
    path = requirePublicAuthRegistrationEndpointPath(PUBLIC_AUTH_REGISTRATION_API.signup);
  } catch {
    throw new PublicAuthRegistrationApiError('AUTH_ENDPOINT_CONFIGURATION_MISSING', 'CONFIGURATION');
  }

  const normalizedKey = typeof idempotencyKey === 'string' ? idempotencyKey.trim() : '';
  if (!UUID_V4_PATTERN.test(normalizedKey)) {
    throw new PublicAuthRegistrationApiError('AUTH_REQUEST_KEY_INVALID', 'UNEXPECTED_RESPONSE');
  }

  let response: Response;
  try {
    response = await apiFetch(path, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': normalizedKey },
    });
  } catch {
    throw new PublicAuthRegistrationApiError('AUTH_SERVICE_UNREACHABLE', 'CONNECTION');
  }

  let rawResponse: unknown;
  try {
    rawResponse = await response.json();
  } catch {
    throw new PublicAuthRegistrationApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }

  const parsedResponse = authApiEnvelopeSchema.safeParse(rawResponse);
  if (!parsedResponse.success) {
    throw new PublicAuthRegistrationApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }

  const envelope = parsedResponse.data;
  if (!response.ok || !envelope.success) {
    throw new PublicAuthRegistrationApiError(
      'AUTH_REQUEST_REJECTED',
      'REQUEST_REJECTED',
      envelope.success ? [] : (envelope.validationErrors ?? []),
      envelope.success ? undefined : envelope.errorCode,
      envelope.success ? response.status : (envelope.statusCode ?? response.status),
    );
  }

  return envelope;
}
