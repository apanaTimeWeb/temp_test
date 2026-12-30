// DATA FLOW: PublicAuthSignInPage -> usePublicAuthLoginMutation -> loginPublicAuth -> apiFetch
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { PUBLIC_AUTH_SIGN_IN_API } from '@/app/frontend_public_auth/auth_sign_in/config/public_auth_sign_in.url_config';
import { PUBLIC_AUTH_ROLE_IDS } from '@/app/frontend_public_auth/auth_sign_in/constants/public_auth_sign_in.constants';
import { requirePublicAuthEndpointPath } from '@/app/frontend_public_auth/auth_sign_in/utils/public_auth_sign_in.utils';
import type {
  PublicAuthApiEnvelope,
  PublicAuthApiErrorCode,
  PublicAuthApiErrorMessages,
  PublicAuthApiValidationError,
  PublicAuthLoginRequest,
  PublicAuthMfaVerifyVariables,
} from '@/app/frontend_public_auth/auth_sign_in/types/public_auth_sign_in.types';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SIGN_IN_ERROR_CODES = {
  INVALID_CREDENTIALS: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'AUTH.SIGN_IN.ACCOUNT_LOCKED',
  ACCOUNT_INACTIVE: 'AUTH.SIGN_IN.ACCOUNT_INACTIVE',
  LIBRARY_INACTIVE: 'AUTH.LIBRARY_INACTIVE',
  ROLE_NOT_ASSIGNED: 'AUTH.SIGN_IN.ROLE_NOT_ASSIGNED',
  IDEMPOTENCY_CONFLICT: 'AUTH.SIGN_IN.IDEMPOTENCY_CONFLICT',
  DATABASE_UNAVAILABLE: 'AUTH.SIGN_IN.DATABASE_UNAVAILABLE',
  RATE_LIMITED_FILTER: 'RATE_LIMIT.REQUEST.EXCEEDED',
  RATE_LIMITED_LEGACY: 'RATE_LIMIT.TOO_MANY_REQUESTS',
} as const;

const signInDataSchema = z
  .object({
    sessionId: z.string(),
    accessToken: z.string().optional(),
    refreshToken: z.string().optional(),
    userId: z.string(),
    email: z.string(),
    displayName: z.string(),
    role: z.enum(PUBLIC_AUTH_ROLE_IDS),
    expiresAt: z.string(),
    refreshExpiresAt: z.string().optional(),
    idempotencyKey: z.string().nullable().optional(),
    mustChangePassword: z.boolean().optional(),
    mfaEnrollmentRequired: z.boolean().optional(),
    mfaRequired: z.boolean().optional(),
    mfaChallengeToken: z.string().optional(),
  })
  .passthrough();

const validationErrorItemSchema = z.object({ field: z.string(), message: z.string() });

const authApiEnvelopeSchema = z.discriminatedUnion('success', [
  z
    .object({
      success: z.literal(true),
      message: z.string(),
      data: signInDataSchema.nullable(),
      requestId: z.string().optional(),
      statusCode: z.number().optional(),
    })
    .passthrough(),
  z
    .object({
      success: z.literal(false),
      message: z.string(),
      data: z.null(),
      error: z.string().optional(),
      errorCode: z.string().optional(),
      statusCode: z.number().optional(),
      requestId: z.string().optional(),
      validationErrors: z.array(validationErrorItemSchema).optional(),
    })
    .passthrough(),
]);

/** Typed API failure with filtered field details, HTTP status, and structured server errorCode (never raw prose). */
export class PublicAuthApiError extends Error {
  readonly validationErrors: readonly PublicAuthApiValidationError[];

  constructor(
    message: string,
    readonly code: PublicAuthApiErrorCode,
    validationErrors: readonly PublicAuthApiValidationError[] = [],
    readonly errorCode?: string,
    readonly statusCode?: number,
  ) {
    super(message);
    this.name = 'PublicAuthApiError';
    this.validationErrors = validationErrors.filter(
      (item) => typeof item.field === 'string' && item.field.trim().length > 0 && typeof item.message === 'string' && item.message.trim().length > 0,
    );
  }
}

/** Map transport status and structured errorCodes to localized safe copy; never display raw server messages. */
export function getPublicAuthApiErrorMessage(error: unknown, messages: PublicAuthApiErrorMessages): string {
  if (!(error instanceof PublicAuthApiError)) return messages.unexpected;
  if (error.code === 'CONFIGURATION') return messages.configuration;
  if (error.code === 'CONNECTION') return messages.connection;
  if (error.code === 'UNEXPECTED_RESPONSE') return messages.unexpected;
  if (error.code === 'REQUEST_REJECTED') {
    if (error.errorCode === SIGN_IN_ERROR_CODES.INVALID_CREDENTIALS && messages.invalidCredentials) return messages.invalidCredentials;
    if (error.errorCode === SIGN_IN_ERROR_CODES.ACCOUNT_LOCKED && messages.accountLocked) return messages.accountLocked;
    if (error.errorCode === SIGN_IN_ERROR_CODES.ACCOUNT_INACTIVE && messages.accountInactive) return messages.accountInactive;
    if (error.errorCode === SIGN_IN_ERROR_CODES.LIBRARY_INACTIVE && messages.libraryInactive) return messages.libraryInactive;
    if (error.errorCode === SIGN_IN_ERROR_CODES.ROLE_NOT_ASSIGNED && messages.roleNotAssigned) return messages.roleNotAssigned;
    if (error.errorCode === SIGN_IN_ERROR_CODES.IDEMPOTENCY_CONFLICT && messages.idempotencyConflict) return messages.idempotencyConflict;
    if ((error.errorCode === SIGN_IN_ERROR_CODES.DATABASE_UNAVAILABLE || error.statusCode === StatusCodes.SERVICE_UNAVAILABLE) && messages.databaseUnavailable) {
      return messages.databaseUnavailable;
    }
    if ((error.errorCode === SIGN_IN_ERROR_CODES.RATE_LIMITED_FILTER || error.errorCode === SIGN_IN_ERROR_CODES.RATE_LIMITED_LEGACY || error.statusCode === StatusCodes.TOO_MANY_REQUESTS) && messages.rateLimited) {
      return messages.rateLimited;
    }
    return messages.requestFailed;
  }
  return messages.unexpected;
}

/**
 * Submits POST /api/auth/login with strict UUIDv4 Idempotency-Key.
 * Uses host apiFetch (returns raw Response for /api/auth/* routes per src/lib/api.ts:110-126).
 */
export async function loginPublicAuth(payload: PublicAuthLoginRequest, idempotencyKey: string): Promise<PublicAuthApiEnvelope> {
  let path: string;
  try {
    path = requirePublicAuthEndpointPath(PUBLIC_AUTH_SIGN_IN_API.login, 'NEXT_PUBLIC_AUTH_LOGIN_PATH');
  } catch {
    throw new PublicAuthApiError('AUTH_ENDPOINT_CONFIGURATION_MISSING', 'CONFIGURATION');
  }

  const normalizedKey = typeof idempotencyKey === 'string' ? idempotencyKey.trim() : '';
  if (!UUID_V4_PATTERN.test(normalizedKey)) {
    throw new PublicAuthApiError('AUTH_REQUEST_KEY_INVALID', 'UNEXPECTED_RESPONSE');
  }

  let response: Response;
  try {
    response = await apiFetch(path, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': normalizedKey },
    });
  } catch {
    throw new PublicAuthApiError('AUTH_SERVICE_UNREACHABLE', 'CONNECTION');
  }

  let rawResponse: unknown;
  try {
    rawResponse = await response.json();
  } catch {
    throw new PublicAuthApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }

  const parsedResponse = authApiEnvelopeSchema.safeParse(rawResponse);
  if (!parsedResponse.success) {
    throw new PublicAuthApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }

  const envelope = parsedResponse.data;
  if (!response.ok || !envelope.success) {
    throw new PublicAuthApiError(
      'AUTH_REQUEST_REJECTED',
      'REQUEST_REJECTED',
      envelope.success ? [] : (envelope.validationErrors ?? []),
      envelope.success ? undefined : envelope.errorCode,
      envelope.success ? response.status : (envelope.statusCode ?? response.status),
    );
  }

  return envelope;
}

/**
 * Submits POST /api/auth/mfa/verify to complete a TOTP or single-use recovery-code challenge (SEC-01).
 */
export async function verifyPublicAuthMfa(payload: PublicAuthMfaVerifyVariables): Promise<PublicAuthApiEnvelope> {
  let response: Response;
  try {
    response = await apiFetch(PUBLIC_AUTH_SIGN_IN_API.mfaVerify, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    throw new PublicAuthApiError('AUTH_SERVICE_UNREACHABLE', 'CONNECTION');
  }
  let rawResponse: unknown;
  try {
    rawResponse = await response.json();
  } catch {
    throw new PublicAuthApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }
  const parsedResponse = authApiEnvelopeSchema.safeParse(rawResponse);
  if (!parsedResponse.success) {
    throw new PublicAuthApiError('AUTH_RESPONSE_INVALID', 'UNEXPECTED_RESPONSE');
  }
  const envelope = parsedResponse.data;
  if (!response.ok || !envelope.success) {
    throw new PublicAuthApiError(
      'AUTH_REQUEST_REJECTED',
      'REQUEST_REJECTED',
      envelope.success ? [] : (envelope.validationErrors ?? []),
      envelope.success ? undefined : envelope.errorCode,
      envelope.success ? response.status : (envelope.statusCode ?? response.status),
    );
  }
  return envelope;
}
