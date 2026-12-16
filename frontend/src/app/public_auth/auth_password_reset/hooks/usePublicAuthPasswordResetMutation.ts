'use client';
import { useMutation } from '@tanstack/react-query';
import {
  getPublicAuthPasswordResetApiErrorMessage,
  PublicAuthPasswordResetApiError,
  resetPublicAuthPassword,
} from '@/app/public_auth/auth_password_reset/api/PublicAuthPasswordResetApi';
import type { PublicAuthPasswordResetRequest } from '@/app/public_auth/auth_password_reset/types/PublicAuthPasswordResetApiTypes';

interface Variables {
  payload: PublicAuthPasswordResetRequest;
  idempotencyKey: string;
}

/** Reset mutation submits the observed combined OTP/password payload; no separate OTP operation is introduced. */
export function usePublicAuthPasswordResetMutation() {
  return useMutation({
    mutationKey: ['auth', 'password-reset'],
    mutationFn: ({ payload, idempotencyKey }: Variables) => resetPublicAuthPassword(payload, idempotencyKey),
  });
}

export function extractPublicAuthPasswordResetValidationErrors(error: unknown) {
  return error instanceof PublicAuthPasswordResetApiError ? error.validationErrors : [];
}

export function resolvePublicAuthPasswordResetErrorMessage(
  error: unknown,
  labels: {
    configuration: string;
    connection: string;
    requestFailed: string;
    unexpected: string;
    otpInvalidOrExpired?: string;
    otpAttemptsExceeded?: string;
    idempotencyConflict?: string;
    rateLimited?: string;
  },
) {
  return getPublicAuthPasswordResetApiErrorMessage(error, labels);
}
