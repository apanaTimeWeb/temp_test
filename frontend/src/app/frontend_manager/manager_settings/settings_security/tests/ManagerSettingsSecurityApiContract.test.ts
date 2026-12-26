import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  changeManagerPassword,
  disableManagerMfa,
  fetchManagerSecuritySettings,
  revokeManagerSecuritySession,
  revokeOtherManagerSecuritySessions,
  setupManagerMfa,
  updateManagerSecuritySettings,
  verifyManagerMfa,
} from '../api/manager_settings_security.api';
import { MANAGER_SETTINGS_SECURITY_API } from '../config/manager_settings_security.url_config';
import { MANAGER_SETTINGS_SECURITY_SCENARIOS } from '../mocks/scenarios/manager_settings_security.scenarios';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_settings_security.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerSecuritySettings validates security payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_sec_1',
      statusCode: 200,
      message: 'ok',
      data: MANAGER_SETTINGS_SECURITY_SCENARIOS.securitySettings,
    });

    const res = await fetchManagerSecuritySettings();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_SECURITY_API.SECURITY, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
  });

  it('fetchManagerSecuritySettings returns 502 INVALID_RESPONSE_SCHEMA on malformed payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_sec_bad',
      statusCode: 200,
      message: 'ok',
      data: 'not-an-object',
    });

    const res = await fetchManagerSecuritySettings();

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(502);
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('updateManagerSecuritySettings forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_sec_mfa',
      statusCode: 200,
      message: 'updated',
      data: { mfaRequired: true },
    });

    const res = await updateManagerSecuritySettings({ mfaRequired: true }, 'idem-sec-mfa-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_SECURITY_API.SECURITY, {
      method: 'PATCH',
      idempotencyKey: 'idem-sec-mfa-1',
      body: JSON.stringify({ mfaRequired: true }),
    });
    expect(res.success).toBe(true);
  });

  it('changeManagerPassword forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_sec_pwd',
      statusCode: 200,
      message: 'updated',
      data: { updated: true, mustChangePassword: false },
    });

    const body = {
      currentPassword: 'OldPassword@1',
      newPassword: 'NewPassword@2',
      confirmPassword: 'NewPassword@2',
    };

    const res = await changeManagerPassword(body, 'idem-sec-pwd-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SETTINGS_SECURITY_API.PASSWORD, {
      method: 'PATCH',
      idempotencyKey: 'idem-sec-pwd-1',
      body: JSON.stringify(body),
    });
    expect(res.success).toBe(true);
  });

  it('revokes single and bulk manager sessions with idempotency keys', async () => {
    mockApiFetch
      .mockResolvedValueOnce({
        success: true,
        requestId: 'req_sec_rev1',
        statusCode: 200,
        message: 'revoked',
        data: { revokedSessionId: 'sess-123' },
      })
      .mockResolvedValueOnce({
        success: true,
        requestId: 'req_sec_rev_all',
        statusCode: 200,
        message: 'revoked others',
        data: { revokedCount: 2 },
      });

    const singleRes = await revokeManagerSecuritySession('sess-123', 'idem-rev-1');
    expect(mockApiFetch).toHaveBeenCalledWith(
      MANAGER_SETTINGS_SECURITY_API.REVOKE_SESSION('sess-123'),
      { method: 'DELETE', idempotencyKey: 'idem-rev-1' },
    );
    expect(singleRes.success).toBe(true);

    const bulkRes = await revokeOtherManagerSecuritySessions('idem-rev-all');
    expect(mockApiFetch).toHaveBeenCalledWith(
      MANAGER_SETTINGS_SECURITY_API.REVOKE_OTHER_SESSIONS,
      { method: 'POST', idempotencyKey: 'idem-rev-all', body: JSON.stringify({}) },
    );
    expect(bulkRes.success).toBe(true);
  });

  it('supports self-service MFA setup/verify/disable endpoints', async () => {
    mockApiFetch
      .mockResolvedValueOnce({ success: true, requestId: 'r1', statusCode: 200, message: 'ok', data: { secretKey: 'ABC', qrPayload: 'otpauth://totp/x' } })
      .mockResolvedValueOnce({ success: true, requestId: 'r2', statusCode: 200, message: 'ok', data: { enabled: true } })
      .mockResolvedValueOnce({ success: true, requestId: 'r3', statusCode: 200, message: 'ok', data: { enabled: false } });

    expect((await setupManagerMfa('k1')).success).toBe(true);
    expect((await verifyManagerMfa('123456', 'k2')).success).toBe(true);
    expect((await disableManagerMfa('123456', 'k3')).success).toBe(true);
  });
});
