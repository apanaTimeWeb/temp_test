import { StatusCodes } from 'http-status-codes';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';
const BASE_PAYLOAD = { email: 'person@example.invalid', password: 'SyntheticPassword1', role: 'admin' } as const;

const ERROR_MESSAGES = {
  configuration: 'Configuration',
  connection: 'Connection',
  requestFailed: 'Request failed',
  unexpected: 'Unexpected',
  invalidCredentials: 'Invalid credentials',
  accountLocked: 'Account locked',
  accountInactive: 'Account inactive',
  libraryInactive: 'Library inactive',
  roleNotAssigned: 'Role not assigned',
  idempotencyConflict: 'Idempotency conflict',
  databaseUnavailable: 'Database unavailable',
  rateLimited: 'Rate limited',
} as const;

function makeResponse(body: unknown, ok = true, status = ok ? StatusCodes.OK : StatusCodes.BAD_REQUEST): Response {
  return { ok, status, json: async () => body } as Response;
}

describe('auth_sign_in API contract safety', () => {
  let api: typeof import('@/app/frontend_public_auth/auth_sign_in/api/public_auth_sign_in.api');
  let apiFetch: (input: string | URL | Request, init?: import('@/lib/api').ApiFetchOptions) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_AUTH_LOGIN_PATH', '/api/auth/login');
    const transport = await import('@/lib/api');
    apiFetch = transport.apiFetch as typeof apiFetch;
    vi.mocked(apiFetch).mockReset();
    api = await import('@/app/frontend_public_auth/auth_sign_in/api/public_auth_sign_in.api');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('preserves the configured endpoint, POST JSON payload, and UUIDv4 idempotency header', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(
      makeResponse({
        success: true,
        message: 'Accepted',
        data: {
          sessionId: '22222222-2222-4222-8222-222222222222',
          userId: '33333333-3333-4333-8333-333333333333',
          email: 'person@example.invalid',
          displayName: 'Aarav Mehta',
          role: 'admin',
          expiresAt: '2026-12-08T00:00:00.000Z',
        },
      }),
    );

    const result = await api.loginPublicAuth(BASE_PAYLOAD, VALID_UUID_V4);

    expect(result.success).toBe(true);
    expect(apiFetch).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(BASE_PAYLOAD),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': VALID_UUID_V4 },
    });
  });

  it('supports unified login payloads omitting role', async () => {
    const unifiedPayload = { email: 'person@example.invalid', password: 'SyntheticPassword1' };
    vi.mocked(apiFetch).mockResolvedValueOnce(
      makeResponse({
        success: true,
        message: 'Accepted',
        data: {
          sessionId: '22222222-2222-4222-8222-222222222222',
          userId: '33333333-3333-4333-8333-333333333333',
          email: 'person@example.invalid',
          displayName: 'Aarav Mehta',
          role: 'manager',
          expiresAt: '2026-12-08T00:00:00.000Z',
        },
      }),
    );
    const result = await api.loginPublicAuth(unifiedPayload, VALID_UUID_V4);
    expect(result.success).toBe(true);
    expect(apiFetch).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(unifiedPayload),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': VALID_UUID_V4 },
    });
  });

  it('accepts an envelope-symmetric null-data replay response', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(makeResponse({ success: true, message: 'Replayed', data: null }));
    const result = await api.loginPublicAuth(BASE_PAYLOAD, VALID_UUID_V4);
    expect(result).toMatchObject({ success: true, message: 'Replayed', data: null });
  });

  it('fails closed before transport when the idempotency key is blank or not UUIDv4', async () => {
    await expect(api.loginPublicAuth(BASE_PAYLOAD, '   ')).rejects.toMatchObject({ code: 'UNEXPECTED_RESPONSE' });
    await expect(api.loginPublicAuth(BASE_PAYLOAD, 'not-a-uuid')).rejects.toMatchObject({ code: 'UNEXPECTED_RESPONSE' });
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('rejects malformed response envelopes instead of trusting a cast', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(makeResponse({ success: 'yes', message: 'bad', data: null }));
    await expect(api.loginPublicAuth(BASE_PAYLOAD, VALID_UUID_V4)).rejects.toMatchObject({ code: 'UNEXPECTED_RESPONSE' });
  });

  it('preserves field identifiers on a rejected response while hiding untrusted server copy', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(
      makeResponse(
        {
          success: false,
          message: 'Untrusted server detail must not be rendered',
          data: null,
          validationErrors: [{ field: 'email', message: 'Invalid' }],
        },
        false,
        StatusCodes.BAD_REQUEST,
      ),
    );

    let caught: unknown;
    try {
      await api.loginPublicAuth(BASE_PAYLOAD, VALID_UUID_V4);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(api.PublicAuthApiError);
    expect(caught).toMatchObject({ code: 'REQUEST_REJECTED', validationErrors: [{ field: 'email', message: 'Invalid' }] });
    expect(api.getPublicAuthApiErrorMessage(caught, ERROR_MESSAGES)).toBe('Request failed');
    expect(api.getPublicAuthApiErrorMessage(caught, ERROR_MESSAGES)).not.toContain('Untrusted server detail');
  });

  it.each([
    ['AUTH.SIGN_IN.INVALID_CREDENTIALS', StatusCodes.UNAUTHORIZED, 'Invalid credentials'],
    ['AUTH.SIGN_IN.ACCOUNT_LOCKED', StatusCodes.TOO_MANY_REQUESTS, 'Account locked'],
    ['AUTH.SIGN_IN.ACCOUNT_INACTIVE', StatusCodes.FORBIDDEN, 'Account inactive'],
    ['AUTH.LIBRARY_INACTIVE', StatusCodes.FORBIDDEN, 'Library inactive'],
    ['AUTH.SIGN_IN.ROLE_NOT_ASSIGNED', StatusCodes.FORBIDDEN, 'Role not assigned'],
    ['AUTH.SIGN_IN.IDEMPOTENCY_CONFLICT', StatusCodes.CONFLICT, 'Idempotency conflict'],
    ['AUTH.SIGN_IN.DATABASE_UNAVAILABLE', StatusCodes.SERVICE_UNAVAILABLE, 'Database unavailable'],
    ['RATE_LIMIT.REQUEST.EXCEEDED', StatusCodes.TOO_MANY_REQUESTS, 'Rate limited'],
    ['AUTH.SIGN_IN.TRANSACTION_FAILED', StatusCodes.INTERNAL_SERVER_ERROR, 'Request failed'],
  ])('maps %s (%d) to safe localized copy', async (errorCode, status, expected) => {
    vi.mocked(apiFetch).mockResolvedValueOnce(
      makeResponse({ success: false, message: 'Raw DB detail', data: null, errorCode, statusCode: status }, false, status),
    );

    let caught: unknown;
    try {
      await api.loginPublicAuth(BASE_PAYLOAD, VALID_UUID_V4);
    } catch (error) {
      caught = error;
    }

    expect(api.getPublicAuthApiErrorMessage(caught, ERROR_MESSAGES)).toBe(expected);
  });

  it('classifies a transport rejection as a connection failure', async () => {
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error('private network detail'));
    await expect(api.loginPublicAuth(BASE_PAYLOAD, VALID_UUID_V4)).rejects.toMatchObject({ code: 'CONNECTION' });
  });
});
