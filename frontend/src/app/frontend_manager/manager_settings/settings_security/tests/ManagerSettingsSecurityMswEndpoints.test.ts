import { MANAGER_SETTINGS_SECURITY_API } from '@/app/frontend_manager/manager_settings/settings_security/config/manager_settings_security.url_config';
import { createManagerSettingsSecurityHandlers } from '@/app/frontend_manager/manager_settings/settings_security/mocks/manager_settings_security_handlers/ManagerSettingsSecurityHandlers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const BASE = 'http://localhost:3000';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerSettingsSecurity MSW v2 Handlers (all 5 verified endpoints)', () => {
  it('serves GET populated and empty envelopes', async () => {
    server.use(...createManagerSettingsSecurityHandlers('populated'));
    const res = await fetch(`${BASE}${MANAGER_SETTINGS_SECURITY_API.SECURITY}`);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { success: boolean }).success).toBe(true);

    server.use(...createManagerSettingsSecurityHandlers('empty'));
    const emptyBody = (await (await fetch(`${BASE}${MANAGER_SETTINGS_SECURITY_API.SECURITY}`)).json()) as { data: { activeSessions: unknown[] } };
    expect(emptyBody.data.activeSessions).toHaveLength(0);
  });

  it('enforces Idempotency-Key on all 4 write endpoints and supports 500/401/timeout', async () => {
    server.use(...createManagerSettingsSecurityHandlers('populated'));
    const writes: Array<{ method: string; url: string }> = [
      { method: 'PATCH', url: MANAGER_SETTINGS_SECURITY_API.SECURITY },
      { method: 'PATCH', url: MANAGER_SETTINGS_SECURITY_API.PASSWORD },
      { method: 'DELETE', url: MANAGER_SETTINGS_SECURITY_API.REVOKE_SESSION('00000000-0000-4000-8000-000000000099') },
      { method: 'POST', url: MANAGER_SETTINGS_SECURITY_API.REVOKE_OTHER_SESSIONS },
    ];
    for (const w of writes) {
      expect((await fetch(`${BASE}${w.url}`, { method: w.method })).status).toBe(400);
      expect((await fetch(`${BASE}${w.url}`, {
        method: w.method,
        headers: { 'Idempotency-Key': '00000000-0000-4000-8000-000000000001' },
      })).status).toBe(200);
    }

    server.use(...createManagerSettingsSecurityHandlers('serverError'));
    expect((await fetch(`${BASE}${MANAGER_SETTINGS_SECURITY_API.SECURITY}`)).status).toBe(500);

    server.use(...createManagerSettingsSecurityHandlers('unauthorized'));
    expect((await fetch(`${BASE}${MANAGER_SETTINGS_SECURITY_API.SECURITY}`)).status).toBe(401);

    server.use(...createManagerSettingsSecurityHandlers('timeout'));
    await expect(fetch(`${BASE}${MANAGER_SETTINGS_SECURITY_API.SECURITY}`)).rejects.toThrow();
  });
});
