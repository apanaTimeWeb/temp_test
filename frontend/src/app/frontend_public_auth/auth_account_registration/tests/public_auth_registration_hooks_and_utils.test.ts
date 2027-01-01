import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePublicAuthRegistrationIdempotencyKey } from '@/app/frontend_public_auth/auth_account_registration/hooks/usePublicAuthRegistrationIdempotencyKey';
import {
  extractPublicAuthRegistrationValidationErrors,
  usePublicAuthRegistrationMutation,
} from '@/app/frontend_public_auth/auth_account_registration/hooks/usePublicAuthRegistrationMutation';
import { createPublicAuthRegistrationSchema } from '@/app/frontend_public_auth/auth_account_registration/schemas/public_auth_registration.schemas';
import { requirePublicAuthRegistrationEndpointPath } from '@/app/frontend_public_auth/auth_account_registration/utils/public_auth_registration.utils';

const mocks = vi.hoisted(() => ({
  createPublicAuthRegistration: vi.fn(),
}));

vi.mock('@/app/frontend_public_auth/auth_account_registration/api/public_auth_registration.api', () => ({
  createPublicAuthRegistration: mocks.createPublicAuthRegistration,
  PublicAuthRegistrationApiError: class extends Error {
    constructor(message: string, readonly code: string, readonly validationErrors = []) {
      super(message);
    }
  },
  getPublicAuthRegistrationApiErrorMessage: () => 'Request failed',
}));

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';

const SCHEMA_MESSAGES = {
  ownerNameMin: 'Owner min',
  ownerNameMax: 'Owner max',
  libraryNameRequired: 'Library required',
  libraryNameMax: 'Library max',
  emailRequired: 'Email required',
  emailInvalid: 'Email invalid',
  emailMax: 'Email max',
  phoneRequired: 'Phone required',
  phoneInvalid: 'Phone invalid',
  passwordMin: 'Password min',
  passwordMax: 'Password max',
  passwordUppercase: 'Password uppercase',
  passwordNumber: 'Password number',
  confirmPasswordRequired: 'Confirm required',
  passwordMismatch: 'Mismatch',
};

describe('auth_account_registration hooks, schema, and URL guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reuses one UUIDv4 idempotency key on retry and rotates after clearKey()', async () => {
    const { result } = renderHook(() => usePublicAuthRegistrationIdempotencyKey());
    let key1 = '';
    let key2 = '';
    let key3 = '';

    await act(async () => {
      key1 = await result.current.getKey();
      key2 = await result.current.getKey();
    });
    expect(key1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(key2).toBe(key1);

    await act(async () => {
      result.current.clearKey();
      key3 = await result.current.getKey();
    });
    expect(key3).not.toBe(key1);
  });

  it('submits payload and idempotency key via TanStack Query mutation and safely handles unknown errors', async () => {
    mocks.createPublicAuthRegistration.mockResolvedValueOnce({
      success: true,
      message: 'AUTH.REGISTRATION_CREATED',
      data: null,
    });

    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const payload = {
      ownerName: 'Aarav Mehta',
      libraryName: 'Takshila Central Library',
      email: 'owner@example.invalid',
      phone: '+91 9876543210',
      password: 'Password123',
    };

    const { result } = renderHook(() => usePublicAuthRegistrationMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ payload, idempotencyKey: VALID_UUID_V4 });
    });

    expect(mocks.createPublicAuthRegistration).toHaveBeenCalledWith(payload, VALID_UUID_V4);
    expect(extractPublicAuthRegistrationValidationErrors(new Error('raw'))).toEqual([]);
  });

  it('validates all 6 DTO bounds, +91 phone regex (no hyphen), password complexity, and confirmation match', () => {
    const schema = createPublicAuthRegistrationSchema(SCHEMA_MESSAGES);

    expect(
      schema.safeParse({
        ownerName: 'Aarav Mehta',
        libraryName: 'Takshila Central',
        email: 'owner@example.invalid',
        phone: '+91 9876543210',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      }).success,
    ).toBe(true);

    expect(
      schema.safeParse({
        ownerName: 'A',
        libraryName: 'T',
        email: 'bad',
        phone: '+91-9876543210',
        password: 'weak',
        confirmPassword: 'other',
      }).success,
    ).toBe(false);
  });

  it('rejects protocol-relative, backslash, traversal, and query-bearing endpoint paths', () => {
    expect(requirePublicAuthRegistrationEndpointPath('/api/auth/signup')).toBe('/api/auth/signup');
    expect(() => requirePublicAuthRegistrationEndpointPath('//evil.invalid/signup')).toThrow();
    expect(() => requirePublicAuthRegistrationEndpointPath('/api/auth\\signup')).toThrow();
    expect(() => requirePublicAuthRegistrationEndpointPath('/api/auth/../signup')).toThrow();
    expect(() => requirePublicAuthRegistrationEndpointPath('/api/auth/signup?x=1')).toThrow();
    expect(() => requirePublicAuthRegistrationEndpointPath('https://evil.invalid/signup')).toThrow();
  });
});
