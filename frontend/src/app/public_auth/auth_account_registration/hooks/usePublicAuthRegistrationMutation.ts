'use client';
import { useMutation } from '@tanstack/react-query';
import {
  createPublicAuthRegistration,
  getPublicAuthRegistrationApiErrorMessage,
  PublicAuthRegistrationApiError,
} from '@/app/public_auth/auth_account_registration/api/PublicAuthRegistrationApi';
import type { PublicAuthRegistrationRequest } from '@/app/public_auth/auth_account_registration/types/PublicAuthRegistrationApiTypes';

interface Variables {
  payload: PublicAuthRegistrationRequest;
  idempotencyKey: string;
}

/** Registration mutation is owned by this autonomous submodule. */
export function usePublicAuthRegistrationMutation() {
  return useMutation({
    mutationKey: ['public-auth-registration', 'create'],
    mutationFn: ({ payload, idempotencyKey }: Variables) => createPublicAuthRegistration(payload, idempotencyKey),
  });
}

export function extractPublicAuthRegistrationValidationErrors(error: unknown) {
  return error instanceof PublicAuthRegistrationApiError ? error.validationErrors : [];
}

export function resolvePublicAuthRegistrationErrorMessage(
  error: unknown,
  labels: {
    configuration: string;
    connection: string;
    requestFailed: string;
    unexpected: string;
    emailAlreadyRegistered?: string;
    phoneAlreadyRegistered?: string;
    idempotencyConflict?: string;
    rateLimited?: string;
  },
) {
  return getPublicAuthRegistrationApiErrorMessage(error, labels);
}
