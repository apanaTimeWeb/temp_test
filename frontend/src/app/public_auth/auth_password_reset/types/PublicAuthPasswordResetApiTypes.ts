/** Frozen reset request body; confirmPassword is client-only and excluded. */
export interface PublicAuthPasswordResetRequest {
  otp: string;
  newPassword: string;
}

/** Response payload matching backend PublicAuthPasswordResetResponseDto. */
export interface PublicAuthPasswordResetResponseData {
  userId: string;
  sessionsRevoked: boolean;
  idempotencyKey: string | null;
}

/** Field-level validation detail used to route safe errors to known form controls. */
export interface PublicAuthPasswordResetValidationError {
  field: string;
  message: string;
}

/** Canonical success envelope aligned with ApiSuccess<T> (Rule 59). */
export interface PublicAuthPasswordResetApiSuccess {
  success: true;
  message: string;
  data: PublicAuthPasswordResetResponseData | null;
  requestId?: string;
  statusCode?: number;
}

/** Canonical failure envelope aligned with ApiFailure (Rule 59). */
export interface PublicAuthPasswordResetApiFailure {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode?: string;
  statusCode?: number;
  requestId?: string;
  validationErrors?: PublicAuthPasswordResetValidationError[];
}

/** Discriminated union response envelope returned by POST /api/auth/reset-password. */
export type PublicAuthPasswordResetApiEnvelope =
  | PublicAuthPasswordResetApiSuccess
  | PublicAuthPasswordResetApiFailure;
