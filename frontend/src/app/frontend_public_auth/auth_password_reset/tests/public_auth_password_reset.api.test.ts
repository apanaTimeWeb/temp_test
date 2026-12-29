import { StatusCodes } from 'http-status-codes';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS } from '@/app/frontend_public_auth/auth_password_reset/mocks/scenarios/public_auth_password_reset.scenarios';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

const VALID_UUID_V4 = '550e8400-e29b-41d4-a716-446655440000';
const BASE_PAYLOAD = { identity: 'qa@library.test', otp: '123456', newPassword: 'SyntheticPassword1' } as const;

function makeResponse(body: unknown, ok = true, status = ok ? StatusCodes.OK : StatusCodes.BAD_REQUEST): Response {
  return { ok, status, json: async () => body } as Response;
}

describe('auth_password_reset API contract safety', () => {
  let api: typeof import('@/app/frontend_public_auth/auth_password_reset/api/public_auth_password_reset.api');
  let apiFetch: (input: string | URL | Request, init?: import('@/lib/api').ApiFetchOptions) => Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_AUTH_RESET_PASSWORD_PATH', '/api/auth/reset-password');
    const transport = await import('@/lib/api');
    apiFetch = transport.apiFetch as typeof apiFetch;
    vi.mocked(apiFetch).mockReset();
    api = await import('@/app/frontend_public_auth/auth_password_reset/api/public_auth_password_reset.api');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('preserves the configured endpoint, POST JSON payload, and UUIDv4 idempotency header', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(
      makeResponse(PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS.ACTIVE_RECORDS.envelope, true, StatusCodes.OK),
    );

    const result = await api.resetPublicAuthPassword(BASE_PAYLOAD, VALID_UUID_V4);

    expect(result.success).toBe(true);
    expect(result.data?.sessionsRevoked).toBe(true);
    expect(apiFetch).toHaveBeenCalledWith('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(BASE_PAYLOAD),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': VALID_UUID_V4 },
    });
  });

  it('fails closed before transport when the idempotency key is blank or not UUIDv4', async () => {
    await expect(api.resetPublicAuthPassword(BASE_PAYLOAD, '   ')).rejects.toMatchObject({
      code: 'UNEXPECTED_RESPONSE',
    });
    await expect(api.resetPublicAuthPassword(BASE_PAYLOAD, 'not-a-uuid')).rejects.toMatchObject({
      code: 'UNEXPECTED_RESPONSE',
    });
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it('rejects malformed response envelopes instead of trusting a cast', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(makeResponse({ success: 'yes', message: 'bad', data: null }));

    await expect(api.resetPublicAuthPassword(BASE_PAYLOAD, VALID_UUID_V4)).rejects.toMatchObject({
      code: 'UNEXPECTED_RESPONSE',
    });
  });

  it('preserves field identifiers on a rejected response but maps user-facing copy safely', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(
      makeResponse(
        {
          success: false,
          message: 'Untrusted server detail must not be rendered',
          data: null,
          validationErrors: [{ field: 'otp', message: 'Invalid' }],
        },
        false,
        StatusCodes.BAD_REQUEST,
      ),
    );

    let caught: unknown;
    try {
      await api.resetPublicAuthPassword(BASE_PAYLOAD, VALID_UUID_V4);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(api.PublicAuthPasswordResetApiError);
    expect(caught).toMatchObject({ code: 'REQUEST_REJECTED', validationErrors: [{ field: 'otp', message: 'Invalid' }] });
    const message = api.getPublicAuthPasswordResetApiErrorMessage(caught, {
      configuration: 'Configuration',
      connection: 'Connection',
      requestFailed: 'Request failed',
      unexpected: 'Unexpected',
    });
    expect(message).toBe('Request failed');
    expect(message).not.toContain('Untrusted server detail');
  });

  it('maps structured backend errorCodes including RATE_LIMIT.REQUEST.EXCEEDED and DATABASE_UNAVAILABLE', async () => {
    const labels = {
      configuration: 'Configuration',
      connection: 'Connection',
      requestFailed: 'Request failed',
      unexpected: 'Unexpected',
      otpInvalidOrExpired: 'OTP invalid or expired',
      otpAttemptsExceeded: 'OTP attempts exceeded',
      idempotencyConflict: 'Idempotency conflict',
      databaseUnavailable: 'Database unavailable',
      rateLimited: 'Rate limited',
    };

    const cases = [
      { scenario: PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS.UNAUTHORIZED_401, expected: 'OTP invalid or expired' },
      { scenario: PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS.OTP_ATTEMPTS_EXCEEDED_401, expected: 'OTP attempts exceeded' },
      { scenario: PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS.CONFLICT_409, expected: 'Idempotency conflict' },
      { scenario: PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS.RATE_LIMITED_429, expected: 'Rate limited' },
      { scenario: PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS.DATABASE_UNAVAILABLE_503, expected: 'Database unavailable' },
      { scenario: PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS.SERVER_500_ERROR, expected: 'Request failed' },
    ];

    for (const { scenario, expected } of cases) {
      vi.mocked(apiFetch).mockResolvedValueOnce(makeResponse(scenario.envelope, false, scenario.status));
      let caught: unknown;
      try {
        await api.resetPublicAuthPassword(BASE_PAYLOAD, VALID_UUID_V4);
      } catch (error) {
        caught = error;
      }
      expect(api.getPublicAuthPasswordResetApiErrorMessage(caught, labels)).toBe(expected);
    }
  });

  it('classifies a transport rejection as a connection failure', async () => {
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error('private network detail'));

    await expect(api.resetPublicAuthPassword(BASE_PAYLOAD, VALID_UUID_V4)).rejects.toMatchObject({
      code: 'CONNECTION',
    });
  });
});
