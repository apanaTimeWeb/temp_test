import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePublicAuthPasswordRecoveryIdempotencyKey } from '@/app/frontend_public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryIdempotencyKey';
import {
  extractPublicAuthPasswordRecoveryValidationErrors,
  usePublicAuthPasswordRecoveryMutation,
} from '@/app/frontend_public_auth/auth_password_recovery/hooks/usePublicAuthPasswordRecoveryMutation';
import { createPublicAuthPasswordRecoverySchema } from '@/app/frontend_public_auth/auth_password_recovery/schemas/public_auth_password_recovery.schemas';
import { requirePublicAuthPasswordRecoveryEndpointPath } from '@/app/frontend_public_auth/auth_password_recovery/utils/public_auth_password_recovery.utils';

const mocks = vi.hoisted(() => ({
  requestPublicAuthPasswordRecovery: vi.fn(),
}));

vi.mock('@/app/frontend_public_auth/auth_password_recovery/api/public_auth_password_recovery.api', () => ({
  requestPublicAuthPasswordRecovery: mocks.requestPublicAuthPasswordRecovery,
  PublicAuthPasswordRecoveryApiError: class extends Error {
    constructor(message: string, readonly code: string, readonly validationErrors = []) {
      super(message);
    }
  },
  getPublicAuthPasswordRecoveryApiErrorMessage: () => 'Request failed',
}));

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';

describe('auth_password_recovery hooks, schema, and URL guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reuses one UUIDv4 idempotency key on retry and rotates after clearKey()', async () => {
    const { result } = renderHook(() => usePublicAuthPasswordRecoveryIdempotencyKey());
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

  it('submits identity-only payload via TanStack Query mutation and isolates unknown errors', async () => {
    mocks.requestPublicAuthPasswordRecovery.mockResolvedValueOnce({
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      data: { accepted: true, idempotencyKey: VALID_UUID_V4 },
    });

    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => usePublicAuthPasswordRecoveryMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        payload: { identity: 'person@example.invalid' },
        idempotencyKey: VALID_UUID_V4,
      });
    });

    expect(mocks.requestPublicAuthPasswordRecovery).toHaveBeenCalledWith(
      { identity: 'person@example.invalid' },
      VALID_UUID_V4,
    );
    expect(extractPublicAuthPasswordRecoveryValidationErrors(new Error('raw'))).toEqual([]);
  });

  it('trims identity and enforces DTO maxLength=255 in Zod schema', () => {
    const schema = createPublicAuthPasswordRecoverySchema({
      identityRequired: 'Identity required',
      identityMax: 'Identity max',
    });

    expect(schema.safeParse({ identity: '  person@example.invalid  ' })).toMatchObject({
      success: true,
      data: { identity: 'person@example.invalid' },
    });
    expect(schema.safeParse({ identity: '   ' }).success).toBe(false);
    expect(schema.safeParse({ identity: 'a'.repeat(256) }).success).toBe(false);
  });

  it('rejects protocol-relative, backslash, traversal, and query-bearing endpoint paths', () => {
    expect(requirePublicAuthPasswordRecoveryEndpointPath('/api/auth/forgot-password')).toBe(
      '/api/auth/forgot-password',
    );
    expect(() => requirePublicAuthPasswordRecoveryEndpointPath('//evil.invalid/recovery')).toThrow();
    expect(() => requirePublicAuthPasswordRecoveryEndpointPath('/api/auth\\forgot-password')).toThrow();
    expect(() => requirePublicAuthPasswordRecoveryEndpointPath('/api/auth/../forgot-password')).toThrow();
    expect(() => requirePublicAuthPasswordRecoveryEndpointPath('/api/auth/forgot-password#x')).toThrow();
    expect(() => requirePublicAuthPasswordRecoveryEndpointPath('https://evil.invalid/recovery')).toThrow();
  });
});
