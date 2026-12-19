import { MANAGER_SEATS_HISTORY_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/config/manager_seats_history.url_config';
import { createManagerSeatsHistoryHandlers } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/mocks/manager_seats_history_handlers/ManagerSeatsHistoryHandlers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const BASE = 'http://localhost:3000';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerSeatsHistory MSW v2 Handlers (verified endpoint: GET /api/v1/manager/seats/history)', () => {
  it('serves populated and empty envelopes', async () => {
    server.use(...createManagerSeatsHistoryHandlers('populated'));
    const popRes = await fetch(`${BASE}${MANAGER_SEATS_HISTORY_API.HISTORY}`);
    expect(popRes.status).toBe(200);
    const popBody = (await popRes.json()) as { success: boolean; data: unknown[] };
    expect(popBody.success).toBe(true);
    expect(Array.isArray(popBody.data)).toBe(true);

    server.use(...createManagerSeatsHistoryHandlers('empty'));
    const emptyRes = await fetch(`${BASE}${MANAGER_SEATS_HISTORY_API.HISTORY}`);
    expect(emptyRes.status).toBe(200);
    const emptyBody = (await emptyRes.json()) as { success: boolean; data: unknown[] };
    expect(emptyBody.success).toBe(true);
    expect(emptyBody.data).toHaveLength(0);
  });

  it('serves 500 serverError, 401 unauthorized, and network timeout/error scenarios', async () => {
    server.use(...createManagerSeatsHistoryHandlers('serverError'));
    const errRes = await fetch(`${BASE}${MANAGER_SEATS_HISTORY_API.HISTORY}`);
    expect(errRes.status).toBe(500);

    server.use(...createManagerSeatsHistoryHandlers('unauthorized'));
    const unauthRes = await fetch(`${BASE}${MANAGER_SEATS_HISTORY_API.HISTORY}`);
    expect(unauthRes.status).toBe(401);

    server.use(...createManagerSeatsHistoryHandlers('timeout'));
    await expect(fetch(`${BASE}${MANAGER_SEATS_HISTORY_API.HISTORY}`)).rejects.toThrow();
  });
});
