'use client';
import { useMutation } from '@tanstack/react-query';
import {
  getPublicAuthPasswordRecoveryApiErrorMessage,
  PublicAuthPasswordRecoveryApiError,
  requestPublicAuthPasswordRecovery,
} from '@/app/public_auth/auth_password_recovery/api/PublicAuthPasswordRecoveryApi';
import type { PublicAuthPasswordRecoveryRequest } from '@/app/public_auth/auth_password_recovery/types/PublicAuthPasswordRecoveryApiTypes';

interface Variables {
  payload: PublicAuthPasswordRecoveryRequest;
  idempotencyKey: string;
}

/** Module-local mutation; backend request contract remains the observed identity-only payload. */
export function usePublicAuthPasswordRecoveryMutation() {
  return useMutation({
    mutationKey: ['auth', 'password-recovery'],
    mutationFn: ({ payload, idempotencyKey }: Variables) => requestPublicAuthPasswordRecovery(payload, idempotencyKey),
  });
}

export function extractPublicAuthPasswordRecoveryValidationErrors(error: unknown) {
  return error instanceof PublicAuthPasswordRecoveryApiError ? error.validationErrors : [];
}

export function resolvePublicAuthPasswordRecoveryErrorMessage(
  error: unknown,
  labels: {
    configuration: string;
    connection: string;
    requestFailed: string;
    unexpected: string;
    idempotencyConflict?: string;
    rateLimited?: string;
  },
) {
  return getPublicAuthPasswordRecoveryApiErrorMessage(error, labels);
}
