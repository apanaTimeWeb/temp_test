// DATA FLOW: PublicAuthResetPasswordPage -> usePublicAuthPasswordResetMutation -> resetPublicAuthPassword -> apiFetch
'use client';

import { useMutation } from '@tanstack/react-query';
import {
  getPublicAuthPasswordResetApiErrorMessage,
  PublicAuthPasswordResetApiError,
  resetPublicAuthPassword,
} from '@/app/frontend_public_auth/auth_password_reset/api/public_auth_password_reset.api';
import type {
  PublicAuthPasswordResetApiErrorMessages,
  PublicAuthPasswordResetMutationVariables,
} from '@/app/frontend_public_auth/auth_password_reset/types/public_auth_password_reset.types';

/** Reset mutation owned by auth_password_reset (TanStack Query v5). */
export function usePublicAuthPasswordResetMutation() {
  return useMutation({
    mutationKey: ['public-auth-password-reset', 'reset'],
    mutationFn: ({ payload, idempotencyKey }: PublicAuthPasswordResetMutationVariables) =>
      resetPublicAuthPassword(payload, idempotencyKey),
  });
}

/** Extract sanitized field-level validation entries from a typed reset API error. */
export function extractPublicAuthPasswordResetValidationErrors(error: unknown) {
  return error instanceof PublicAuthPasswordResetApiError ? error.validationErrors : [];
}

/** Resolve a localized, user-safe error string without surfacing raw server prose. */
export function resolvePublicAuthPasswordResetErrorMessage(
  error: unknown,
  labels: PublicAuthPasswordResetApiErrorMessages,
) {
  return getPublicAuthPasswordResetApiErrorMessage(error, labels);
}
