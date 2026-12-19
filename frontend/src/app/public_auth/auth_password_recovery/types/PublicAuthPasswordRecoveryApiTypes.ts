/** Request body matching backend PublicAuthPasswordRecoveryRequestDto (identity only). */
export interface PublicAuthPasswordRecoveryRequest {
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
