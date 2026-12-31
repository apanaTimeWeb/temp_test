import type { ReactNode, RefObject } from 'react';
import type { FieldErrors, UseFormHandleSubmit, UseFormRegister } from 'react-hook-form';
import type { PublicAuthRole } from '@/app/frontend_public_auth/auth_sign_in/constants/public_auth_sign_in.constants';

/** Validated sign-in request payload matching backend PublicAuthSignInRequestDto. */
export interface PublicAuthLoginRequest {
  email: string;
  password: string;
  role?: PublicAuthRole;
}

/** Form values inferred from the sign-in Zod schema. */
export interface PublicAuthLoginFormData {
  email: string;
  password: string;
  role?: PublicAuthRole;
}

/** Role selector UI option configuration (navigation context only, never authorization). */
export interface RoleOptionConfig {
  id: PublicAuthRole;
  label: string;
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
  mfaEnrollmentRequired?: boolean;
  mfaRequired?: boolean;
  mfaChallengeToken?: string;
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

/** Safe internal error classification; server prose is never trusted as user-facing copy. */
export type PublicAuthApiErrorCode = 'CONFIGURATION' | 'CONNECTION' | 'UNEXPECTED_RESPONSE' | 'REQUEST_REJECTED';

/** Localized, user-safe copy supplied by the owning sign-in form. */
export interface PublicAuthApiErrorMessages {
  configuration: string;
  connection: string;
  requestFailed: string;
  unexpected: string;
  invalidCredentials?: string;
  accountLocked?: string;
  accountInactive?: string;
  libraryInactive?: string;
  roleNotAssigned?: string;
  idempotencyConflict?: string;
  databaseUnavailable?: string;
  rateLimited?: string;
}

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthSignInSchemaMessages {
  emailRequired: string;
  emailMax?: string;
  passwordRequired: string;
  passwordMax?: string;
}

/** Variables passed to the MFA verification mutation hook. */
export interface PublicAuthMfaVerifyVariables {
  mfaChallengeToken: string;
  code: string;
  isRecoveryCode?: boolean;
}

/** Variables passed to the sign-in TanStack Query mutation hook. */
export interface PublicAuthLoginMutationVariables {
  payload: PublicAuthLoginRequest;
  idempotencyKey: string;
}

/** Props contract for PublicAuthSignInForm. */
export interface PublicAuthSignInFormProps {
  formRef: RefObject<HTMLFormElement>;
  selectedRoleId?: PublicAuthRole;
  isBusy: boolean;
  loginSuccess: boolean;
  showPw: boolean;
  onTogglePw: () => void;
  forgotPasswordHref: string;
  signupHref: string;
  requiredLabel: string;
  hidePasswordLabel: string;
  showPasswordLabel: string;
  register: UseFormRegister<PublicAuthLoginFormData>;
  errors: FieldErrors<PublicAuthLoginFormData>;
  handleSubmit: UseFormHandleSubmit<PublicAuthLoginFormData>;
  onSubmit: (data: PublicAuthLoginFormData) => Promise<void>;
  onInvalid: () => void;
}

/** Props contract for PublicAuthSignInRoleSelector. */
export interface PublicAuthSignInRoleSelectorProps {
  roles: readonly RoleOptionConfig[];
  selectedRole: RoleOptionConfig;
  disabled: boolean;
  onSelect: (role: RoleOptionConfig) => void;
}

/** Props contract for PublicAuthSignInErrorBoundary. */
export interface PublicAuthSignInErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
  children: ReactNode;
}

/** State contract for PublicAuthSignInErrorBoundary. */
export interface PublicAuthSignInErrorBoundaryState {
  hasError: boolean;
}
