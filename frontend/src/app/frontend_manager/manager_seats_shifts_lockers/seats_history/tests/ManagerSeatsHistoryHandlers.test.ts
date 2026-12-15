import { MANAGER_SEATS_HISTORY_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/config/manager_seats_history.url_config';
import {
  MANAGER_SEATS_SHIFTS_LOCKERS_HISTORY_FIXTURE,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/mocks/manager_seats_history_fixtures/ManagerSeatsHistoryApiFixtures';
import { managerSeatsShiftsLockersHandlers } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/mocks/manager_seats_history_handlers/ManagerSeatsHistoryHandlers';
import { normalizeManagerLockerMatrixStatus,normalizeManagerSeatMatrixStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryMatrixStatus';
import { normalizeManagerSeatsAllocationStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryStatusNormalization';
import { setupServer } from 'msw/node';
import { afterAll,afterEach,beforeAll,describe,expect,it } from 'vitest';

const server = setupServer(...managerSeatsShiftsLockersHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Manager Seats History read-only MSW fixtures', () => {
  it('serves mapper-compatible payloads from module-owned GET URLs', async () => {
    const response = await fetch(`http://localhost${MANAGER_SEATS_HISTORY_API.HISTORY}`);
    expect(response.ok).toBe(true);
    expect(await response.json()).toEqual(MANAGER_SEATS_SHIFTS_LOCKERS_HISTORY_FIXTURE);
  });

  it('serves empty/error states through an existing GET handler only', async () => {
    const emptyResponse = await fetch(`http://localhost${MANAGER_SEATS_HISTORY_API.HISTORY}?__testMode=empty`);
    const errorResponse = await fetch(`http://localhost${MANAGER_SEATS_HISTORY_API.HISTORY}?__testMode=error`);
    expect(await emptyResponse.json()).toEqual([]);
    expect(errorResponse.status).toBe(503);
    expect(managerSeatsShiftsLockersHandlers).toHaveLength(1);
  });

  it('keeps unrecognized statuses unknown rather than implying a successful state', () => {
    expect(normalizeManagerSeatMatrixStatus('future-status-test')).toBe('unknown');
    expect(normalizeManagerLockerMatrixStatus('future-status-test')).toBe('unknown');
    expect(normalizeManagerSeatsAllocationStatus('UnrecognizedTestStatus')).toBe('unknown');
  });
});
