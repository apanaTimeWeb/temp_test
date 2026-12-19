/** Validated frontend registration request DTO; confirmPassword is client-only and excluded. */
export interface PublicAuthRegistrationRequest {
  ownerName: string;
  libraryName: string;
  email: string;
  phone: string;
  password: string;
}

/** Backend response payload matching PublicAuthRegistrationResponseDto (POST /auth/signup). */
export interface PublicAuthRegistrationResponseData {
  registrationId: string;
  userId: string;
  ownerName: string;
  libraryName: string;
  email: string;
  phone: string;
  status: 'PENDING_WIZARD' | 'COMPLETED' | 'CANCELLED';
  idempotencyKey: string;
  createdAt: string;
}

/** Field-level validation detail used to route safe errors to known form controls. */
export interface PublicAuthRegistrationValidationError {
  field: string;
  message: string;
}

/** Canonical success envelope aligned with ApiSuccess<T> (Rule 59). */
export interface PublicAuthRegistrationApiSuccess {
  success: true;
  message: string;
  data: PublicAuthRegistrationResponseData | null;
  requestId?: string;
  statusCode?: number;
}

/** Canonical failure envelope aligned with ApiFailure (Rule 59). */
export interface PublicAuthRegistrationApiFailure {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode?: string;
  statusCode?: number;
  requestId?: string;
  validationErrors?: PublicAuthRegistrationValidationError[];
}

/** Discriminated union response envelope returned by POST /api/auth/signup. */
export type PublicAuthRegistrationApiEnvelope =
  | PublicAuthRegistrationApiSuccess
  | PublicAuthRegistrationApiFailure;
