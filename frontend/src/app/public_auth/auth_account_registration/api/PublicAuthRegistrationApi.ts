import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { PUBLIC_AUTH_REGISTRATION_API_PATH } from '@/app/public_auth/auth_account_registration/config/public_auth_registration_url_config';
import { requirePublicAuthRegistrationEndpointPath } from '@/app/public_auth/auth_account_registration/utils/PublicAuthRegistrationUrlGuard';
import type { PublicAuthRegistrationApiEnvelope, PublicAuthRegistrationRequest, PublicAuthRegistrationValidationError } from '@/app/public_auth/auth_account_registration/types/PublicAuthRegistrationApiTypes';

const authApiEnvelopeSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.unknown().refine((value) => value !== undefined, 'Required by the observed frontend API envelope').nullable(),
  error: z.string().optional(),
  errorCode: z.string().optional(),
  statusCode: z.number().optional(),
  validationErrors: z.array(z.object({ field: z.string(), message: z.string() })).optional(),
}).passthrough();

/** Safe internal classification; server text is not trusted as user-facing copy. */
type PublicAuthRegistrationApiErrorCode = 'CONFIGURATION' | 'CONNECTION' | 'UNEXPECTED_RESPONSE' | 'REQUEST_REJECTED';

/** Localized, user-safe copy supplied by the owning form. */
interface PublicAuthRegistrationApiErrorMessages {
  configuration: string;
  connection: string;
  requestFailed: string;
  unexpected: string;
  emailAlreadyRegistered?: string;
  phoneAlreadyRegistered?: string;
  idempotencyConflict?: string;
  rateLimited?: string;
}

/** Typed API failure with filtered field details and structured server errorCode (never raw prose). */
export class PublicAuthRegistrationApiError extends Error {
  readonly validationErrors: readonly PublicAuthRegistrationValidationError[];

  constructor(
    message: string,
    readonly code: PublicAuthRegistrationApiErrorCode,
    validationErrors: readonly PublicAuthRegistrationValidationError[] = [],
    readonly errorCode?: string,
  ) {
    super(message);
    this.name = 'PublicAuthRegistrationApiError';
    this.validationErrors = validationErrors.filter(
      (item) => typeof item.field === 'string' && item.field.trim().length > 0
        && typeof item.message === 'string' && item.message.trim().length > 0,
    );
  }
}

/** Map transport and structured errorCodes to localized safe copy; never display raw server messages. */
export function getPublicAuthRegistrationApiErrorMessage(error: unknown, messages: PublicAuthRegistrationApiErrorMessages): string {
  if (!(error instanceof PublicAuthRegistrationApiError)) return messages.unexpected;
  if (error.code === 'CONFIGURATION') return messages.configuration;
  if (error.code === 'CONNECTION') return messages.connection;
  if (error.code === 'UNEXPECTED_RESPONSE') return messages.unexpected;
  if (error.code === 'REQUEST_REJECTED') {
    if (error.errorCode === 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED' && messages.emailAlreadyRegistered) {
      return messages.emailAlreadyRegistered;
    }
    if (error.errorCode === 'AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED' && messages.phoneAlreadyRegistered) {
      return messages.phoneAlreadyRegistered;
    }
    if (error.errorCode === 'AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT' && messages.idempotencyConflict) {
      return messages.idempotencyConflict;
    }
    if (error.errorCode === 'RATE_LIMIT.TOO_MANY_REQUESTS' && messages.rateLimited) {
      return messages.rateLimited;
    }
    return messages.requestFailed;
  }
  return messages.unexpected;
}

/** Submits the observed registration payload with its existing idempotency key. */
export async function createPublicAuthRegistration(payload: PublicAuthRegistrationRequest, idempotencyKey: string): Promise<PublicAuthRegistrationApiEnvelope> {
  let path: string;
  try {
    path = requirePublicAuthRegistrationEndpointPath(PUBLIC_AUTH_REGISTRATION_API_PATH);
  } catch {
    throw new PublicAuthRegistrationApiError('AUTH_ENDPOINT_CONFIGURATION_MISSING', 'CONFIGURATION');
  }

  if (typeof idempotencyKey !== 'string' || idempotencyKey.trim().length === 0) {
    throw new PublicAuthRegistrationApiError('AUTH_REQUEST_KEY_INVALID', 'UNEXPECTED_RESPONSE');
  }

  let response: Response;
  try {
    response = await apiFetch(path, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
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
    // Preserve field identity and structured errorCode; server-provided prose remains untrusted.
    throw new PublicAuthRegistrationApiError(
      'AUTH_REQUEST_REJECTED',
      'REQUEST_REJECTED',
      envelope.success ? [] : envelope.validationErrors ?? [],
      envelope.success ? undefined : envelope.errorCode,
    );
  }

  return envelope;
}
