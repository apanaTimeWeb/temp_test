import type { PublicAuthRole } from '@/app/public_auth/auth_sign_in/utils/PublicAuthSignInConstants';

/** Request shapes represent the fields collected by this frontend and matched to backend PublicAuthSignInRequestDto. */
export interface PublicAuthLoginRequest {
  email: string;
  password: string;
  role: PublicAuthRole;
}

/** Session payload returned by POST /api/v1/auth/login inside ApiSuccess.data. */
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

/** Envelope required by WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md (Rule 59). */
export interface PublicAuthApiEnvelope<T = PublicAuthSignInResponseData | null> {
  success: boolean;
  message: string;
  data: T | null;
  requestId?: string;
  error?: string;
  errorCode?: string;
  statusCode?: number;
  validationErrors?: PublicAuthApiValidationError[];
}
