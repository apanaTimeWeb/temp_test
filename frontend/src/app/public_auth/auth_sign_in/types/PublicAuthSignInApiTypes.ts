import type { PublicAuthRole } from '@/app/public_auth/auth_sign_in/utils/PublicAuthSignInConstants';

/** Validated sign-in request payload matching backend PublicAuthSignInRequestDto. */
export interface PublicAuthLoginRequest {
  email: string;
  password: string;
  role: PublicAuthRole;
}

/** Session payload returned by POST /api/auth/login inside ApiSuccess.data. */
export interface PublicAuthSignInResponseData {
  sessionId: string;
  accessToken?: string;
  refreshToken?: string;
  userId: string;
  email: string;
  displayName: string;
  role: PublicAuthRole;
  expiresAt: string;
  refreshExpiresAt?: string;
  idempotencyKey?: string | null;
  mustChangePassword?: boolean;
}

/** Field-level validation detail returned by the frontend API envelope contract. */
export interface PublicAuthApiValidationError {
  field: string;
  message: string;
}

/** Canonical success envelope aligned with ApiSuccess<T> (Rule 59). */
export interface PublicAuthSignInApiSuccess {
  success: true;
  message: string;
  data: PublicAuthSignInResponseData | null;
  requestId?: string;
  statusCode?: number;
}

/** Canonical failure envelope aligned with ApiFailure (Rule 59). */
export interface PublicAuthSignInApiFailure {
  success: false;
  message: string;
  data: null;
  error?: string;
  errorCode?: string;
  statusCode?: number;
  requestId?: string;
  validationErrors?: PublicAuthApiValidationError[];
}

/** Discriminated union response envelope returned by POST /api/auth/login. */
export type PublicAuthApiEnvelope = PublicAuthSignInApiSuccess | PublicAuthSignInApiFailure;
