import type { ReactNode } from 'react';

/** Request body matching backend PublicAuthPasswordRecoveryRequestDto (identity only). */
export interface PublicAuthPasswordRecoveryRequest {
  identity: string;
}

/** Form values inferred from the password recovery Zod schema. */
export interface PublicAuthPasswordRecoveryFormData {
  identity: string;
}

/** Response payload matching backend PublicAuthPasswordRecoveryResponseDto. */
export interface PublicAuthPasswordRecoveryResponseData {
  accepted: boolean;
  idempotencyKey: string | null;
}

/** Field-level validation detail used to route safe errors to known form controls. */
export interface PublicAuthPasswordRecoveryValidationError {
  field: string;
  message: string;
}

/** Canonical success envelope aligned with ApiSuccess<T> (Rule 59). */
export interface PublicAuthPasswordRecoveryApiSuccess {
  success: true;
  message: string;
  data: PublicAuthPasswordRecoveryResponseData | null;
  requestId?: string;
  statusCode?: number;
}

/** Canonical failure envelope aligned with ApiFailure (Rule 59). */
export interface PublicAuthPasswordRecoveryApiFailure {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode?: string;
  statusCode?: number;
  requestId?: string;
  validationErrors?: PublicAuthPasswordRecoveryValidationError[];
}

/** Discriminated union response envelope returned by POST /api/auth/forgot-password. */
export type PublicAuthPasswordRecoveryApiEnvelope =
  | PublicAuthPasswordRecoveryApiSuccess
  | PublicAuthPasswordRecoveryApiFailure;

/** Safe internal classification; server prose is not trusted as user-facing copy. */
export type PublicAuthPasswordRecoveryApiErrorCode =
  | 'CONFIGURATION'
  | 'CONNECTION'
  | 'UNEXPECTED_RESPONSE'
  | 'REQUEST_REJECTED';

/** Localized, user-safe copy supplied by the owning form. */
export interface PublicAuthPasswordRecoveryApiErrorMessages {
  configuration: string;
  connection: string;
  requestFailed: string;
  unexpected: string;
  idempotencyConflict?: string;
  databaseUnavailable?: string;
  rateLimited?: string;
}

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthPasswordRecoverySchemaMessages {
  identityRequired: string;
  identityMax?: string;
}

/** Variables passed to the password recovery TanStack Query mutation hook. */
export interface PublicAuthPasswordRecoveryMutationVariables {
  payload: PublicAuthPasswordRecoveryRequest;
  idempotencyKey: string;
}

/** Props contract for PublicAuthPasswordRecoveryErrorBoundary. */
export interface PublicAuthPasswordRecoveryErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
  children: ReactNode;
}

/** State contract for PublicAuthPasswordRecoveryErrorBoundary. */
export interface PublicAuthPasswordRecoveryErrorBoundaryState {
  hasError: boolean;
}
