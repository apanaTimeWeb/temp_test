import { MANAGER_SETTINGS_BRANCH_INFO_API } from '@/app/frontend_manager/manager_settings/settings_branch_info/config/manager_settings_branch_info.url_config';
import { createManagerSettingsBranchInfoHandlers } from '@/app/frontend_manager/manager_settings/settings_branch_info/mocks/manager_settings_branch_info_handlers/ManagerSettingsBranchInfoHandlers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const BASE = 'http://localhost:3000';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerSettingsBranchInfo MSW v2 Handlers (GET & PATCH)', () => {
  it('serves GET populated and empty envelopes', async () => {
    server.use(...createManagerSettingsBranchInfoHandlers('populated'));
    const popRes = await fetch(`${BASE}${MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO}`);
    expect(popRes.status).toBe(200);
    expect(((await popRes.json()) as { success: boolean }).success).toBe(true);

    server.use(...createManagerSettingsBranchInfoHandlers('empty'));
    const emptyRes = await fetch(`${BASE}${MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO}`);
    expect(emptyRes.status).toBe(200);
    expect(((await emptyRes.json()) as { data: Record<string, unknown> }).data).toEqual({});
  });

  it('enforces Idempotency-Key on PATCH and supports error/401/timeout', async () => {
    server.use(...createManagerSettingsBranchInfoHandlers('populated'));
    const missing = await fetch(`${BASE}${MANAGER_SETTINGS_BRANCH_INFO_API.UPDATE_INFO}`, { method: 'PATCH' });
    expect(missing.status).toBe(400);
    const ok = await fetch(`${BASE}${MANAGER_SETTINGS_BRANCH_INFO_API.UPDATE_INFO}`, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': '00000000-0000-4000-8000-000000000001' },
    });
    expect(ok.status).toBe(200);

    server.use(...createManagerSettingsBranchInfoHandlers('serverError'));
    expect((await fetch(`${BASE}${MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO}`)).status).toBe(500);

    server.use(...createManagerSettingsBranchInfoHandlers('unauthorized'));
    expect((await fetch(`${BASE}${MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO}`)).status).toBe(401);

    server.use(...createManagerSettingsBranchInfoHandlers('timeout'));
    await expect(fetch(`${BASE}${MANAGER_SETTINGS_BRANCH_INFO_API.GET_INFO}`)).rejects.toThrow();
  });
});
