import { MANAGER_LOCKERS_MANAGEMENT_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.url_config';
import {
  MANAGER_SEATS_SHIFTS_LOCKERS_LOCKERS_FIXTURE,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/mocks/manager_lockers_management_fixtures/ManagerLockersManagementApiFixtures';
import { managerSeatsShiftsLockersHandlers } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/mocks/manager_lockers_management_handlers/ManagerLockersManagementHandlers';
import { normalizeManagerLockerMatrixStatus,normalizeManagerSeatMatrixStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementMatrixStatus';
import { normalizeManagerSeatsAllocationStatus } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementStatusNormalization';
import { setupServer } from 'msw/node';
import { afterAll,afterEach,beforeAll,describe,expect,it } from 'vitest';

const server = setupServer(...managerSeatsShiftsLockersHandlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('Manager Lockers Management read-only MSW fixtures', () => {
  it('serves mapper-compatible payloads from module-owned GET URLs', async () => {
    const response = await fetch(`http://localhost${MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS}`);
    expect(response.ok).toBe(true);
    expect(await response.json()).toEqual(MANAGER_SEATS_SHIFTS_LOCKERS_LOCKERS_FIXTURE);
  });

  it('serves empty/error states through an existing GET handler only', async () => {
    const emptyResponse = await fetch(`http://localhost${MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS}?__testMode=empty`);
    const errorResponse = await fetch(`http://localhost${MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS}?__testMode=error`);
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
