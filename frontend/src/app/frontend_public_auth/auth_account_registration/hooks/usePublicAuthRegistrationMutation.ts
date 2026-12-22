// DATA FLOW: PublicAuthRegistrationPage -> usePublicAuthRegistrationMutation -> createPublicAuthRegistration -> apiFetch
'use client';

import { useMutation } from '@tanstack/react-query';
import {
  createPublicAuthRegistration,
  getPublicAuthRegistrationApiErrorMessage,
  PublicAuthRegistrationApiError,
} from '@/app/frontend_public_auth/auth_account_registration/api/public_auth_registration.api';
import type {
  PublicAuthRegistrationApiErrorMessages,
  PublicAuthRegistrationMutationVariables,
} from '@/app/frontend_public_auth/auth_account_registration/types/public_auth_registration.types';

/**
 * Registration mutation hook owned by auth_account_registration (TanStack Query v5).
 * Dependencies: createPublicAuthRegistration and module-scoped mutation key.
 */
export function usePublicAuthRegistrationMutation() {
  return useMutation({
    mutationKey: ['public-auth-registration', 'create'],
    mutationFn: ({ payload, idempotencyKey }: PublicAuthRegistrationMutationVariables) =>
      createPublicAuthRegistration(payload, idempotencyKey),
  });
}

/** Extract sanitized field-level validation entries from a typed registration API error. */
export function extractPublicAuthRegistrationValidationErrors(error: unknown) {
  return error instanceof PublicAuthRegistrationApiError ? error.validationErrors : [];
}

/** Resolve a localized, user-safe error string without surfacing raw server prose. */
export function resolvePublicAuthRegistrationErrorMessage(
  error: unknown,
  labels: PublicAuthRegistrationApiErrorMessages,
) {
  return getPublicAuthRegistrationApiErrorMessage(error, labels);
}
