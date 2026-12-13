'use client';

import { useMutation } from '@tanstack/react-query';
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
 * Dependencies: the feature API client and a required per-intent idempotency key supplied by the form.
 */
export function usePublicAuthLoginMutation() {
  return useMutation({
    mutationKey: ['auth', 'login'],
    mutationFn: async ({ payload, idempotencyKey }: PublicAuthLoginMutationVariables) => {
      const loginEnvelope = await loginPublicAuth(payload, idempotencyKey);
      if (typeof window !== 'undefined' && loginEnvelope?.data) {
        const sessionData = loginEnvelope.data as { accessToken?: string; mustChangePassword?: boolean };
        if (typeof sessionData.accessToken === 'string' && sessionData.accessToken.length > 0) {
          window.localStorage.setItem('auth_token', sessionData.accessToken);
        }
        window.localStorage.setItem('user', JSON.stringify(loginEnvelope.data));
        if (sessionData.mustChangePassword) {
          window.localStorage.setItem('must_change_password', 'true');
        } else {
          window.localStorage.removeItem('must_change_password');
        }
      }
      return loginEnvelope;
    },
  });
}

export function extractPublicAuthLoginValidationErrors(error: unknown) {
  return error instanceof PublicAuthApiError ? error.validationErrors : [];
}

export function resolvePublicAuthLoginErrorMessage(
  error: unknown,
  labels: { configuration: string; connection: string; requestFailed: string; unexpected: string },
) {
  return getPublicAuthApiErrorMessage(error, labels);
}
