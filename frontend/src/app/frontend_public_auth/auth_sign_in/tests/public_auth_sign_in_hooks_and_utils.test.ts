import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePublicAuthIdempotencyKey } from '@/app/frontend_public_auth/auth_sign_in/hooks/usePublicAuthSignInIdempotencyKey';
import { usePublicAuthLoginMutation } from '@/app/frontend_public_auth/auth_sign_in/hooks/usePublicAuthSignInMutation';
import { createPublicAuthLoginSchema } from '@/app/frontend_public_auth/auth_sign_in/schemas/public_auth_sign_in.schemas';
import { requirePublicAuthEndpointPath } from '@/app/frontend_public_auth/auth_sign_in/utils/public_auth_sign_in.utils';

const mocks = vi.hoisted(() => ({
  loginPublicAuth: vi.fn(),
  persistAuthSession: vi.fn(),
}));

vi.mock('@/app/frontend_public_auth/auth_sign_in/api/public_auth_sign_in.api', () => ({
  loginPublicAuth: mocks.loginPublicAuth,
  PublicAuthApiError: class extends Error {},
  getPublicAuthApiErrorMessage: () => 'Request failed',
}));

vi.mock('@/lib/auth', () => ({
  persistAuthSession: mocks.persistAuthSession,
}));

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';

describe('auth_sign_in hooks, schema, and URL guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reuses one UUIDv4 idempotency key on retry and rotates only after clearKey()', async () => {
    const { result } = renderHook(() => usePublicAuthIdempotencyKey());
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

  it('persists server-verified role (not client role override) and clears QueryClient cache on login', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(['stale_tenant_key'], { leaked: true });
    const clearSpy = vi.spyOn(queryClient, 'clear');

    mocks.loginPublicAuth.mockResolvedValueOnce({
      success: true,
      message: 'AUTH.SIGN_IN_SUCCESS',
      data: {
        sessionId: '22222222-2222-4222-8222-222222222222',
        userId: '33333333-3333-4333-8333-333333333333',
        email: 'person@example.invalid',
        displayName: 'Aarav Mehta',
        role: 'manager',
        expiresAt: '2026-12-08T00:00:00.000Z',
      },
    });

    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => usePublicAuthLoginMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        payload: { email: 'person@example.invalid', password: 'SyntheticPassword1', role: 'superadmin' },
        idempotencyKey: VALID_UUID_V4,
      });
    });

    expect(mocks.persistAuthSession).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'manager', userId: '33333333-3333-4333-8333-333333333333' }),
    );
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(['stale_tenant_key'])).toBeUndefined();
  });

  it('enforces DTO maxLength=255 and trims email in the Zod schema', () => {
    const schema = createPublicAuthLoginSchema({
      emailRequired: 'Email required',
      emailMax: 'Email max',
      passwordRequired: 'Password required',
      passwordMax: 'Password max',
    });

    expect(schema.safeParse({ email: '  user@example.invalid  ', password: 'secret' })).toMatchObject({
      success: true,
      data: { email: 'user@example.invalid', password: 'secret' },
    });
    expect(schema.safeParse({ email: '  user@example.invalid  ', password: 'secret', role: 'admin' })).toMatchObject({
      success: true,
      data: { email: 'user@example.invalid', password: 'secret', role: 'admin' },
    });
    expect(schema.safeParse({ email: 'a'.repeat(256), password: 'secret', role: 'admin' }).success).toBe(false);
    expect(schema.safeParse({ email: 'user@example.invalid', password: 'p'.repeat(256), role: 'admin' }).success).toBe(
      false,
    );
  });

  it('rejects protocol-relative, backslash, traversal, and query-bearing endpoint paths', () => {
    expect(requirePublicAuthEndpointPath('/api/auth/login', 'KEY')).toBe('/api/auth/login');
    expect(() => requirePublicAuthEndpointPath('//evil.invalid/login', 'KEY')).toThrow();
    expect(() => requirePublicAuthEndpointPath('/api/auth\\login', 'KEY')).toThrow();
    expect(() => requirePublicAuthEndpointPath('/api/auth/../login', 'KEY')).toThrow();
    expect(() => requirePublicAuthEndpointPath('/api/auth/login#frag', 'KEY')).toThrow();
    expect(() => requirePublicAuthEndpointPath('https://evil.invalid/login', 'KEY')).toThrow();
  });
});
