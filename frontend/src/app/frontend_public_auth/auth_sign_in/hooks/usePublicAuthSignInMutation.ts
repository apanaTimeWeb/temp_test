// DATA FLOW: PublicAuthSignInPage -> usePublicAuthLoginMutation -> loginPublicAuth -> persistAuthSession + queryClient.clear()
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { persistAuthSession, type AuthSessionPayload } from '@/lib/auth';
import {
  getPublicAuthApiErrorMessage,
  loginPublicAuth,
  PublicAuthApiError,
  verifyPublicAuthMfa,
} from '@/app/frontend_public_auth/auth_sign_in/api/public_auth_sign_in.api';
import type {
  PublicAuthApiErrorMessages,
  PublicAuthLoginMutationVariables,
  PublicAuthMfaVerifyVariables,
} from '@/app/frontend_public_auth/auth_sign_in/types/public_auth_sign_in.types';

/**
 * Owns TanStack Query v5 pending/error lifecycle for the auth login mutation.
 * Persists authenticated session via @/lib/auth using the server-verified role (never trusting client role over API data)
 * and clears stale cached queries across role/user switches.
 */
export function usePublicAuthLoginMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['public-auth-sign-in', 'login'],
    mutationFn: async ({ payload, idempotencyKey }: PublicAuthLoginMutationVariables) => {
      const loginEnvelope = await loginPublicAuth(payload, idempotencyKey);
      if (loginEnvelope?.data && typeof loginEnvelope.data === 'object' && !loginEnvelope.data.mfaRequired) {
        const sessionPayload: AuthSessionPayload = {
          ...loginEnvelope.data,
          role: loginEnvelope.data.role,
        };
        persistAuthSession(sessionPayload);
        queryClient.clear();
      }
      return loginEnvelope;
    },
  });
}

/** Completes the MFA challenge step and persists the resulting verified session (SEC-01). */
export function usePublicAuthMfaVerifyMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['public-auth-sign-in', 'mfa-verify'],
    mutationFn: async (variables: PublicAuthMfaVerifyVariables) => {
      const envelope = await verifyPublicAuthMfa(variables);
      if (envelope?.data && typeof envelope.data === 'object') {
        persistAuthSession({ ...envelope.data, role: envelope.data.role });
        queryClient.clear();
      }
      return envelope;
    },
  });
}

/** Extract sanitized field-level validation entries from a typed sign-in API error. */
export function extractPublicAuthLoginValidationErrors(error: unknown) {
  return error instanceof PublicAuthApiError ? error.validationErrors : [];
}

/** Resolve a localized, user-safe error string without surfacing raw server prose. */
export function resolvePublicAuthLoginErrorMessage(error: unknown, labels: PublicAuthApiErrorMessages) {
  return getPublicAuthApiErrorMessage(error, labels);
}
