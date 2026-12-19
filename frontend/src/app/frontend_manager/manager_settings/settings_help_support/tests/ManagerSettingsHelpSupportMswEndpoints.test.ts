import { MANAGER_SETTINGS_HELP_SUPPORT_API } from '@/app/frontend_manager/manager_settings/settings_help_support/config/manager_settings_help_support.url_config';
import { createManagerSettingsHelpSupportHandlers } from '@/app/frontend_manager/manager_settings/settings_help_support/mocks/manager_settings_help_support_handlers/ManagerSettingsHelpSupportHandlers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const BASE = 'http://localhost:3000';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerSettingsHelpSupport MSW v2 Handlers (all 5 verified endpoints)', () => {
  it('serves all 4 GET endpoints in populated and empty scenarios', async () => {
    server.use(...createManagerSettingsHelpSupportHandlers('populated'));
    for (const ep of [
      MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS,
      MANAGER_SETTINGS_HELP_SUPPORT_API.DETAIL_TICKET('tkt-1'),
      MANAGER_SETTINGS_HELP_SUPPORT_API.ANNOUNCEMENTS,
      MANAGER_SETTINGS_HELP_SUPPORT_API.SYSTEM_STATUS,
    ]) {
      const res = await fetch(`${BASE}${ep}`);
      expect(res.status).toBe(200);
      expect(((await res.json()) as { success: boolean }).success).toBe(true);
    }

    server.use(...createManagerSettingsHelpSupportHandlers('empty'));
    const emptyBody = (await (await fetch(`${BASE}${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}`)).json()) as { data: unknown[] };
    expect(emptyBody.data).toHaveLength(0);
  });

  it('enforces Idempotency-Key on POST create ticket and supports 500/401/timeout', async () => {
    server.use(...createManagerSettingsHelpSupportHandlers('populated'));
    const missing = await fetch(`${BASE}${MANAGER_SETTINGS_HELP_SUPPORT_API.CREATE_TICKET}`, { method: 'POST' });
    expect(missing.status).toBe(400);
    const ok = await fetch(`${BASE}${MANAGER_SETTINGS_HELP_SUPPORT_API.CREATE_TICKET}`, {
      method: 'POST',
      headers: { 'Idempotency-Key': '00000000-0000-4000-8000-000000000001' },
    });
    expect(ok.status).toBe(201);

    server.use(...createManagerSettingsHelpSupportHandlers('serverError'));
    expect((await fetch(`${BASE}${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}`)).status).toBe(500);

    server.use(...createManagerSettingsHelpSupportHandlers('unauthorized'));
    expect((await fetch(`${BASE}${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}`)).status).toBe(401);

    server.use(...createManagerSettingsHelpSupportHandlers('timeout'));
    await expect(fetch(`${BASE}${MANAGER_SETTINGS_HELP_SUPPORT_API.LIST_TICKETS}`)).rejects.toThrow();
  });
});
