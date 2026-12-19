import { MANAGER_SEATS_MATRIX_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/config/manager_seats_matrix.url_config';
import { createManagerSeatsMatrixHandlers } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/mocks/manager_seats_matrix_handlers/ManagerSeatsMatrixHandlers';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const BASE = 'http://localhost:3000';

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ManagerSeatsMatrix MSW v2 Handlers (all 8 verified endpoints)', () => {
  it('serves GET matrix, allocations, and candidates envelopes', async () => {
    server.use(...createManagerSeatsMatrixHandlers('populated'));
    for (const ep of [MANAGER_SEATS_MATRIX_API.SEAT_MATRIX, MANAGER_SEATS_MATRIX_API.ALLOCATIONS, MANAGER_SEATS_MATRIX_API.CANDIDATES]) {
      const res = await fetch(`${BASE}${ep}`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { success: boolean; data: unknown[] };
      expect(body.success).toBe(true);
      expect(Array.isArray(body.data)).toBe(true);
    }
  });

  it('enforces Idempotency-Key on all 5 write endpoints', async () => {
    server.use(...createManagerSeatsMatrixHandlers('populated'));
    const writes: Array<{ method: string; url: string; expected: number }> = [
      { method: 'POST', url: MANAGER_SEATS_MATRIX_API.SEAT_CREATE, expected: 201 },
      { method: 'POST', url: MANAGER_SEATS_MATRIX_API.SEAT_ALLOCATE, expected: 200 },
      { method: 'POST', url: MANAGER_SEATS_MATRIX_API.SEAT_SWAP, expected: 200 },
      { method: 'PATCH', url: MANAGER_SEATS_MATRIX_API.SEAT_UPDATE('seat-uuid-1'), expected: 200 },
      { method: 'PATCH', url: MANAGER_SEATS_MATRIX_API.SEAT_RELEASE('seat-uuid-1'), expected: 200 },
    ];
    for (const w of writes) {
      const missing = await fetch(`${BASE}${w.url}`, { method: w.method });
      expect(missing.status).toBe(400);
      const ok = await fetch(`${BASE}${w.url}`, {
        method: w.method,
        headers: { 'Idempotency-Key': '00000000-0000-4000-8000-000000000001' },
      });
      expect(ok.status).toBe(w.expected);
    }
  });

  it('supports empty, serverError, unauthorized, and timeout scenarios', async () => {
    server.use(...createManagerSeatsMatrixHandlers('empty'));
    const emptyBody = (await (await fetch(`${BASE}${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`)).json()) as { data: unknown[] };
    expect(emptyBody.data).toHaveLength(0);

    server.use(...createManagerSeatsMatrixHandlers('serverError'));
    expect((await fetch(`${BASE}${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`)).status).toBe(500);

    server.use(...createManagerSeatsMatrixHandlers('unauthorized'));
    expect((await fetch(`${BASE}${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`)).status).toBe(401);

    server.use(...createManagerSeatsMatrixHandlers('timeout'));
    await expect(fetch(`${BASE}${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}`)).rejects.toThrow();
  });
});
