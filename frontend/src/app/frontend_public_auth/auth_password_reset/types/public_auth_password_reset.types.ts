import type { ReactNode } from 'react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';

/** Frozen reset request body; confirmPassword is client-only and excluded. */
export interface PublicAuthPasswordResetRequest {
  identity: string;
  otp: string;
  newPassword: string;
}

/** Form values inferred from the password reset Zod schema. */
export interface PublicAuthResetPasswordFormData extends PublicAuthPasswordResetRequest {
  confirmPassword: string;
}

/** Password-strength meter score range (0..4). */
export type PublicAuthPasswordStrengthScore = 0 | 1 | 2 | 3 | 4;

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

/** Safe internal classification; server prose is not trusted as user-facing copy. */
export type PublicAuthPasswordResetApiErrorCode =
  | 'CONFIGURATION'
  | 'CONNECTION'
  | 'UNEXPECTED_RESPONSE'
  | 'REQUEST_REJECTED';

/** Localized, user-safe copy supplied by the owning form. */
export interface PublicAuthPasswordResetApiErrorMessages {
  configuration: string;
  connection: string;
  requestFailed: string;
  unexpected: string;
  otpInvalidOrExpired?: string;
  otpAttemptsExceeded?: string;
  idempotencyConflict?: string;
  databaseUnavailable?: string;
  rateLimited?: string;
}

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthPasswordResetSchemaMessages {
  identityRequired: string;
  identityMax: string;
  otpLength: string;
  otpDigits: string;
  passwordMin: string;
  passwordMax?: string;
  passwordUppercase: string;
  passwordNumber: string;
  confirmPasswordRequired: string;
  passwordMismatch: string;
}

/** Variables passed to the reset TanStack Query mutation hook. */
export interface PublicAuthPasswordResetMutationVariables {
  payload: PublicAuthPasswordResetRequest;
  idempotencyKey: string;
}

/** Props contract for PublicAuthPasswordResetOtpInput. */
export interface PublicAuthPasswordResetOtpInputProps {
  value: string;
  disabled: boolean;
  invalid: boolean;
  errorId?: string;
  label: string;
  digitLabel: string;
  requiredLabel: string;
  onChange: (value: string) => void;
}

/** Props contract for PublicAuthPasswordResetPasswordFields. */
export interface PublicAuthPasswordResetPasswordFieldsProps {
  t: (key: string) => string;
  isBusy: boolean;
  newPassword: string;
  confirmPassword: string;
  register: UseFormRegister<PublicAuthResetPasswordFormData>;
  errors: FieldErrors<PublicAuthResetPasswordFormData>;
  inputBaseClass: string;
  inputErrorClass: string;
}

/** Props contract for PublicAuthPasswordResetSuccessView. */
export interface PublicAuthPasswordResetSuccessViewProps {
  title: string;
  description: string;
  backToLoginLabel: string;
  loginHref: string;
}

/** Props contract for PublicAuthPasswordResetErrorBoundary. */
export interface PublicAuthPasswordResetErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
  children: ReactNode;
}

/** State contract for PublicAuthPasswordResetErrorBoundary. */
export interface PublicAuthPasswordResetErrorBoundaryState {
  hasError: boolean;
}
