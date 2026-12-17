'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { persistAuthSession, type AuthSessionPayload } from '@/lib/auth';
import {
  getPublicAuthApiErrorMessage,
  loginPublicAuth,
  PublicAuthApiError,
} from '@/app/public_auth/auth_sign_in/api/PublicAuthSignInApi';
import type { PublicAuthLoginRequest } from '@/app/public_auth/auth_sign_in/types/PublicAuthSignInApiTypes';

interface PublicAuthLoginMutationVariables {
  payload: PublicAuthLoginRequest;
  idempotencyKey: string;
}

/**
 * Owns TanStack Query v5 pending/error lifecycle for the auth login mutation.
 * Persists authenticated token/user via @/lib/auth and clears stale cached queries across role/user switches.
 */
export function usePublicAuthLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['auth', 'login'],
    mutationFn: async ({ payload, idempotencyKey }: PublicAuthLoginMutationVariables) => {
      const loginEnvelope = await loginPublicAuth(payload, idempotencyKey);
      if (loginEnvelope?.data && typeof loginEnvelope.data === 'object') {
        const sessionPayload: AuthSessionPayload = { ...loginEnvelope.data, role: payload.role };
        persistAuthSession(sessionPayload);
      }
      queryClient.clear();
      return loginEnvelope;
    },
  });
}

export function extractPublicAuthLoginValidationErrors(error: unknown) {
  return error instanceof PublicAuthApiError ? error.validationErrors : [];
}

export function resolvePublicAuthLoginErrorMessage(
  error: unknown,
  labels: {
    configuration: string;
    connection: string;
    requestFailed: string;
    unexpected: string;
    invalidCredentials?: string;
    accountLocked?: string;
    accountInactive?: string;
    roleNotAssigned?: string;
    idempotencyConflict?: string;
    rateLimited?: string;
  },
) {
  return getPublicAuthApiErrorMessage(error, labels);
}
