import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  allotManagerLocker,
  fetchManagerLockers,
  releaseManagerLocker,
  reportManagerLockerLostKey,
} from '../api/manager_lockers_management.api';
import { MANAGER_LOCKERS_MANAGEMENT_API } from '../config/manager_lockers_management.url_config';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_lockers_management.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerLockers validates and normalizes locker rows', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_lock_1',
      statusCode: 200,
      message: 'ok',
      data: [
        {
          id: 'L-01',
          lockerNumber: 'L-01',
          status: 'OCCUPIED',
          studentName: 'Aarav Sharma',
          smartId: 'STU-101',
          assignedSince: '2026-03-01T00:00:00.000Z',
        },
      ],
    });

    const res = await fetchManagerLockers();

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS, {
      method: 'GET',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data).toHaveLength(1);
      expect(res.data[0].status).toBe('Occupied');
    }
  });

  it('fetchManagerLockers returns 502 INVALID_RESPONSE_SCHEMA on malformed payload', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_lock_bad',
      statusCode: 200,
      message: 'ok',
      data: 'not-an-array',
    });

    const res = await fetchManagerLockers();

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.statusCode).toBe(502);
      expect(res.errorCode).toBe('INVALID_RESPONSE_SCHEMA');
    }
  });

  it('allotManagerLocker forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_lock_allot',
      statusCode: 200,
      message: 'allotted',
      data: { id: 'L-02', status: 'OCCUPIED', studentName: 'Priya Verma', smartId: 'STU-102' },
    });

    const res = await allotManagerLocker(
      'L-02',
      { memberId: 'STU-102', expiryDate: '2026-07-01' },
      'idem-lock-allot-1',
    );

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_ALLOT('L-02'), {
      method: 'POST',
      idempotencyKey: 'idem-lock-allot-1',
      body: JSON.stringify({ memberId: 'STU-102', expiryDate: '2026-07-01' }),
    });
    expect(res.success).toBe(true);
  });

  it('reportManagerLockerLostKey forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_lock_lost',
      statusCode: 200,
      message: 'updated',
      data: { id: 'L-01', status: 'MAINTENANCE', lostKeyReported: true, lostKeyFine: 50000 },
    });

    const res = await reportManagerLockerLostKey('L-01', 50000, 'idem-lock-lost-1');

    expect(mockApiFetch).toHaveBeenCalledWith(
      MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_REPORT_LOST_KEY('L-01'),
      {
        method: 'PATCH',
        idempotencyKey: 'idem-lock-lost-1',
        body: JSON.stringify({ fineMinor: 50000 }),
      },
    );
    expect(res.success).toBe(true);
  });

  it('releaseManagerLocker forwards idempotencyKey and validates response', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_lock_release',
      statusCode: 200,
      message: 'released',
      data: { id: 'L-01', status: 'FREE' },
    });

    const res = await releaseManagerLocker('L-01', 'idem-lock-release-1');

    expect(mockApiFetch).toHaveBeenCalledWith(
      MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_RELEASE('L-01'),
      {
        method: 'PATCH',
        idempotencyKey: 'idem-lock-release-1',
      },
    );
    expect(res.success).toBe(true);
  });
});
