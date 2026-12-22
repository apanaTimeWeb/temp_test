import type { ReactNode, RefObject } from 'react';
import type { FieldErrors, SubmitErrorHandler, UseFormHandleSubmit, UseFormRegister } from 'react-hook-form';
import type { PUBLIC_AUTH_REGISTRATION_STATUS_IDS } from '@/app/frontend_public_auth/auth_account_registration/constants/public_auth_registration.constants';

/** Registration status literal union derived from constants. */
export type PublicAuthRegistrationStatus = (typeof PUBLIC_AUTH_REGISTRATION_STATUS_IDS)[number];

/** Password-strength meter score range (0..4). */
export type PublicAuthPasswordStrengthScore = 0 | 1 | 2 | 3 | 4;

/** Validated frontend registration request DTO; confirmPassword is client-only and excluded. */
export interface PublicAuthRegistrationRequest {
  ownerName: string;
  libraryName: string;
  email: string;
  phone: string;
  password: string;
}

/** Form values inferred from the registration Zod schema. */
export interface PublicAuthRegistrationFormData extends PublicAuthRegistrationRequest {
  confirmPassword: string;
}

/** Backend response payload matching PublicAuthRegistrationResponseDto (POST /auth/signup). */
export interface PublicAuthRegistrationResponseData {
  registrationId: string;
  userId: string;
  ownerName: string;
  libraryName: string;
  email: string;
  phone: string;
  status: PublicAuthRegistrationStatus;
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

/** Safe internal classification; server prose is not trusted as user-facing copy. */
export type PublicAuthRegistrationApiErrorCode =
  | 'CONFIGURATION'
  | 'CONNECTION'
  | 'UNEXPECTED_RESPONSE'
  | 'REQUEST_REJECTED';

/** Localized, user-safe copy supplied by the owning form. */
export interface PublicAuthRegistrationApiErrorMessages {
  configuration: string;
  connection: string;
  requestFailed: string;
  unexpected: string;
  emailAlreadyRegistered?: string;
  phoneAlreadyRegistered?: string;
  idempotencyConflict?: string;
  databaseUnavailable?: string;
  rateLimited?: string;
}

/** Localized validation copy supplied to the module-owned Zod schema factory. */
export interface PublicAuthRegistrationSchemaMessages {
  ownerNameMin: string;
  ownerNameMax?: string;
  libraryNameRequired: string;
  libraryNameMax?: string;
  emailRequired: string;
  emailInvalid: string;
  emailMax?: string;
  phoneRequired: string;
  phoneInvalid: string;
  passwordMin: string;
  passwordMax?: string;
  passwordUppercase: string;
  passwordNumber: string;
  confirmPasswordRequired: string;
  passwordMismatch: string;
}

/** Variables passed to the registration TanStack Query mutation hook. */
export interface PublicAuthRegistrationMutationVariables {
  payload: PublicAuthRegistrationRequest;
  idempotencyKey: string;
}

/** Props contract for PublicAuthRegistrationForm. */
export interface PublicAuthRegistrationFormProps {
  t: (key: string) => string;
  formRef: RefObject<HTMLFormElement>;
  isBusy: boolean;
  password: string;
  confirmPassword: string;
  register: UseFormRegister<PublicAuthRegistrationFormData>;
  errors: FieldErrors<PublicAuthRegistrationFormData>;
  handleSubmit: UseFormHandleSubmit<PublicAuthRegistrationFormData>;
  onSubmit: (values: PublicAuthRegistrationFormData) => Promise<void>;
  onInvalid: SubmitErrorHandler<PublicAuthRegistrationFormData>;
}

/** Props contract for PublicAuthRegistrationPasswordFields. */
export interface PublicAuthRegistrationPasswordFieldsProps {
  t: (key: string) => string;
  isBusy: boolean;
  password: string;
  confirmPassword: string;
  register: UseFormRegister<PublicAuthRegistrationFormData>;
  errors: FieldErrors<PublicAuthRegistrationFormData>;
  inputBaseClass: string;
  inputErrorClass: string;
}

/** Props contract for PublicAuthRegistrationHeader. */
export interface PublicAuthRegistrationHeaderProps {
  title: string;
  description: string;
}

/** Props contract for PublicAuthRegistrationBrandBanner. */
export interface PublicAuthRegistrationBrandBannerProps {
  brandName: string;
  tagline: string;
}

/** Props contract for PublicAuthRegistrationErrorBoundary. */
export interface PublicAuthRegistrationErrorBoundaryProps {
  title: string;
  description: string;
  retryLabel: string;
  children: ReactNode;
}

/** State contract for PublicAuthRegistrationErrorBoundary. */
export interface PublicAuthRegistrationErrorBoundaryState {
  hasError: boolean;
}
