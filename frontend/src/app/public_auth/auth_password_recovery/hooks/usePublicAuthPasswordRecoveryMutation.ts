// DATA FLOW: PublicAuthPasswordRecoveryPage -> usePublicAuthPasswordRecoveryMutation -> requestPublicAuthPasswordRecovery -> apiFetch
'use client';

import { useMutation } from '@tanstack/react-query';
import {
  getPublicAuthPasswordRecoveryApiErrorMessage,
  PublicAuthPasswordRecoveryApiError,
  requestPublicAuthPasswordRecovery,
  type PublicAuthPasswordRecoveryApiErrorMessages,
} from '@/app/public_auth/auth_password_recovery/api/PublicAuthPasswordRecoveryApi';
import type { PublicAuthPasswordRecoveryRequest } from '@/app/public_auth/auth_password_recovery/types/PublicAuthPasswordRecoveryApiTypes';

interface PublicAuthPasswordRecoveryMutationVariables {
  payload: PublicAuthPasswordRecoveryRequest;
  idempotencyKey: string;
}

/** Module-local mutation owned by auth_password_recovery (TanStack Query v5). */
export function usePublicAuthPasswordRecoveryMutation() {
  return useMutation({
    mutationKey: ['public-auth-password-recovery', 'request'],
    mutationFn: ({ payload, idempotencyKey }: PublicAuthPasswordRecoveryMutationVariables) =>
      requestPublicAuthPasswordRecovery(payload, idempotencyKey),
  });
}

/** Extract sanitized field-level validation entries from a typed recovery API error. */
export function extractPublicAuthPasswordRecoveryValidationErrors(error: unknown) {
  return error instanceof PublicAuthPasswordRecoveryApiError ? error.validationErrors : [];
}

/** Resolve a localized, user-safe error string without surfacing raw server prose. */
export function resolvePublicAuthPasswordRecoveryErrorMessage(
  error: unknown,
  labels: PublicAuthPasswordRecoveryApiErrorMessages,
) {
  return getPublicAuthPasswordRecoveryApiErrorMessage(error, labels);
}
