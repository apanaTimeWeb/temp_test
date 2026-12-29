import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicAuthPasswordResetApiError, resetPublicAuthPassword } from '@/app/frontend_public_auth/auth_password_reset/api/public_auth_password_reset.api';
import { PUBLIC_AUTH_PASSWORD_RESET_ERROR_CODES } from '@/app/frontend_public_auth/auth_password_reset/constants/public_auth_password_reset.constants';
import { usePublicAuthPasswordResetIdempotencyKey } from '@/app/frontend_public_auth/auth_password_reset/hooks/usePublicAuthPasswordResetIdempotencyKey';
import {
  extractPublicAuthPasswordResetValidationErrors,
  resolvePublicAuthPasswordResetErrorMessage,
  usePublicAuthPasswordResetMutation,
} from '@/app/frontend_public_auth/auth_password_reset/hooks/usePublicAuthPasswordResetMutation';
import {
  createPublicAuthResetPasswordSchema,
  PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS,
} from '@/app/frontend_public_auth/auth_password_reset/schemas/public_auth_password_reset.schemas';
import { requirePublicAuthPasswordResetEndpointPath } from '@/app/frontend_public_auth/auth_password_reset/utils/public_auth_password_reset.utils';

vi.mock('@/app/frontend_public_auth/auth_password_reset/api/public_auth_password_reset.api', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/app/frontend_public_auth/auth_password_reset/api/public_auth_password_reset.api')>();
  return {
    ...actual,
    resetPublicAuthPassword: vi.fn(),
  };
});

const UUID_ONE = '11111111-1111-4111-8111-111111111111';
const UUID_TWO = '22222222-2222-4222-8222-222222222222';

const SCHEMA_MESSAGES = {
  identityRequired: 'Identity required',
  identityMax: 'Identity too long',
  otpLength: 'OTP length invalid',
  otpDigits: 'OTP digits only',
  passwordMin: 'Password too short',
  passwordMax: 'Password too long',
  passwordUppercase: 'Needs uppercase',
  passwordNumber: 'Needs number',
  confirmPasswordRequired: 'Confirm required',
  passwordMismatch: 'Mismatch',
};

const ERROR_LABELS = {
  configuration: 'Config error',
  connection: 'Connection error',
  requestFailed: 'Request failed',
  unexpected: 'Unexpected error',
  otpInvalidOrExpired: 'OTP expired',
  otpAttemptsExceeded: 'Attempts exceeded',
  idempotencyConflict: 'Conflict',
  databaseUnavailable: 'DB down',
  rateLimited: 'Too many requests',
};

describe('auth_password_reset hooks, schema & url guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reuses idempotency key for retries on the same intent and rotates after clearKey()', async () => {
    const randomUuidSpy = vi
      .spyOn(globalThis.crypto, 'randomUUID')
      .mockReturnValueOnce(UUID_ONE)
      .mockReturnValueOnce(UUID_TWO);
    const { result } = renderHook(() => usePublicAuthPasswordResetIdempotencyKey());

    const first = await result.current.getKey();
    const retry = await result.current.getKey();
    expect(first).toBe(UUID_ONE);
    expect(retry).toBe(UUID_ONE);
    expect(randomUuidSpy).toHaveBeenCalledTimes(1);

    act(() => result.current.clearKey());
    const nextIntent = await result.current.getKey();
    expect(nextIntent).toBe(UUID_TWO);
    expect(randomUuidSpy).toHaveBeenCalledTimes(2);
  });

  it('executes reset mutation with TanStack Query v5 and exposes safe error extraction', async () => {
    vi.mocked(resetPublicAuthPassword).mockResolvedValueOnce({
      success: true,
      message: 'Reset complete',
      data: { userId: 'u-1', sessionsRevoked: true, idempotencyKey: UUID_ONE },
      statusCode: StatusCodes.OK,
    });
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => usePublicAuthPasswordResetMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        payload: { identity: 'qa@library.test', otp: '123456', newPassword: 'ValidPassword1' },
        idempotencyKey: UUID_ONE,
      });
    });

    expect(resetPublicAuthPassword).toHaveBeenCalledWith(
      { identity: 'qa@library.test', otp: '123456', newPassword: 'ValidPassword1' },
      UUID_ONE,
    );

    const apiError = new PublicAuthPasswordResetApiError(
      'REQUEST_REJECTED',
      'REQUEST_REJECTED',
      [{ field: 'otp', message: 'raw server msg' }],
      PUBLIC_AUTH_PASSWORD_RESET_ERROR_CODES.OTP_INVALID_OR_EXPIRED,
      StatusCodes.UNAUTHORIZED,
    );
    expect(extractPublicAuthPasswordResetValidationErrors(apiError)).toEqual([
      { field: 'otp', message: 'raw server msg' },
    ]);
    expect(extractPublicAuthPasswordResetValidationErrors(new Error('raw'))).toEqual([]);
    expect(resolvePublicAuthPasswordResetErrorMessage(apiError, ERROR_LABELS)).toBe('OTP expired');
  });

  it('validates 6-digit OTP, password complexity, DTO max 128, and confirmation match', () => {
    const schema = createPublicAuthResetPasswordSchema(SCHEMA_MESSAGES);

    expect(
      schema.safeParse({
        identity: 'qa@library.test',
        otp: '123456',
        newPassword: 'ValidPassword1',
        confirmPassword: 'ValidPassword1',
      }).success,
    ).toBe(true);

    expect(
      schema.safeParse({
        identity: '   ',
        otp: '123456',
        newPassword: 'ValidPassword1',
        confirmPassword: 'ValidPassword1',
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        identity: 'qa@library.test',
        otp: '12ab56',
        newPassword: 'ValidPassword1',
        confirmPassword: 'ValidPassword1',
      }).success,
    ).toBe(false);

    expect(
      schema.safeParse({
        identity: 'qa@library.test',
        otp: '123456',
        newPassword: 'a'.repeat(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MAX + 1) + 'A1',
        confirmPassword: 'a'.repeat(PUBLIC_AUTH_PASSWORD_RESET_FIELD_LIMITS.PASSWORD_MAX + 1) + 'A1',
      }).success,
    ).toBe(false);

    const mismatch = schema.safeParse({
      identity: 'qa@library.test',
      otp: '123456',
      newPassword: 'ValidPassword1',
      confirmPassword: 'DifferentPassword1',
    });
    expect(mismatch.success).toBe(false);
    if (!mismatch.success) {
      expect(mismatch.error.issues[0]?.message).toBe('Mismatch');
    }
  });

  it('accepts only relative query-free paths in requirePublicAuthPasswordResetEndpointPath', () => {
    expect(requirePublicAuthPasswordResetEndpointPath('/api/auth/reset-password')).toBe('/api/auth/reset-password');
    expect(() => requirePublicAuthPasswordResetEndpointPath('')).toThrow();
    expect(() => requirePublicAuthPasswordResetEndpointPath('//evil.invalid/api')).toThrow();
    expect(() => requirePublicAuthPasswordResetEndpointPath('https://evil.invalid/api')).toThrow();
    expect(() => requirePublicAuthPasswordResetEndpointPath('/api/auth/reset-password#hash')).toThrow();
    expect(() => requirePublicAuthPasswordResetEndpointPath('/api/auth/reset-password\\bad')).toThrow();
  });
});
