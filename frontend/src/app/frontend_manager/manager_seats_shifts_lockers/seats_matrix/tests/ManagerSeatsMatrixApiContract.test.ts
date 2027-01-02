import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiModule from '@/lib/api';
import {
  allocateManagerMatrixSeat,
  createManagerMatrixSeat,
  fetchManagerSeatMatrixAllocations,
  fetchManagerSeatMatrixCandidates,
  fetchManagerSeatsMatrix,
  releaseManagerMatrixSeat,
  swapManagerMatrixSeats,
  updateManagerMatrixSeat,
} from '../api/manager_seats_matrix.api';
import { formatMatrixLocalIsoDate } from '../utils/ManagerSeatsMatrixFormatting';
import { MANAGER_SEATS_MATRIX_API } from '../config/manager_seats_matrix.url_config';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

const mockApiFetch = vi.mocked(apiModule.apiFetch) as unknown as ReturnType<typeof vi.fn>;

describe('manager_seats_matrix.api contract', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
  });

  it('fetchManagerSeatsMatrix validates and normalizes seat rows', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_seat_1',
      statusCode: 200,
      message: 'ok',
      data: [
        {
          id: 'seat-uuid-1',
          seatNumber: 'S-1',
          status: 'OCCUPIED',
          studentName: 'Aarav Sharma',
          smartId: 'STU-101',
          shift: 'Morning (6AM–2PM)',
          wing: 'AC Hall A',
          shiftAllocations: {
            Morning: { student: 'Aarav Sharma', smartId: 'STU-101', studentGender: 'Male', expiry: '2026-12-31', status: 'OCCUPIED' },
            Evening: { invalidEntry: true },
          },
        },
      ],
    });

    const rows = await fetchManagerSeatsMatrix();

    expect(mockApiFetch).toHaveBeenCalledWith(`${MANAGER_SEATS_MATRIX_API.SEAT_MATRIX}?page=1&limit=100`);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe('S-1');
    expect(rows[0].status).toBe('occupied');
    expect(rows[0].shiftAllocations).toEqual({
      Morning: { student: 'Aarav Sharma', smartId: 'STU-101', studentGender: 'Male', expiry: '2026-12-31', status: 'occupied' },
    });
  });

  it('fetchManagerSeatsMatrix throws safe fallback without leaking internal backend message', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: false,
      requestId: 'req_seat_err',
      statusCode: 500,
      message: 'Seat matrix service unavailable',
    });

    await expect(fetchManagerSeatsMatrix()).rejects.toThrow('Unable to load seats/shifts/lockers data.');
  });

  it('allocateManagerMatrixSeat forwards idempotencyKey', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_seat_alloc',
      statusCode: 201,
      message: 'allocated',
      data: { id: 'seat-uuid-2' },
    });

    const payload = {
      branchId: 'lib_505',
      seatId: '2',
      memberId: 'STU-102',
      shiftId: 'shift-morning',
    };

    const res = await allocateManagerMatrixSeat(payload, 'idem-seat-alloc-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SEATS_MATRIX_API.SEAT_ALLOCATE, {
      method: 'POST',
      idempotencyKey: 'idem-seat-alloc-1',
      body: JSON.stringify(payload),
    });
    expect(res.success).toBe(true);
  });

  it('releaseManagerMatrixSeat forwards idempotencyKey', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_seat_rel',
      statusCode: 200,
      message: 'released',
      data: { id: 'seat-uuid-1' },
    });

    const res = await releaseManagerMatrixSeat('1', 'idem-seat-rel-1');

    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SEATS_MATRIX_API.SEAT_RELEASE('1'), {
      method: 'PATCH',
      idempotencyKey: 'idem-seat-rel-1',
    });
    expect(res.success).toBe(true);
  });

  it('fetchManagerSeatMatrixCandidates fetches and normalizes active member candidates', async () => {
    mockApiFetch.mockResolvedValueOnce({
      success: true,
      requestId: 'req_seat_cand_1',
      statusCode: 200,
      message: 'ok',
      data: [
        {
          id: 'mem-uuid-1',
          name: 'Priya Sharma',
          smartId: 'LIB-102',
          phone: '9000000001',
          gender: 'Female',
          exam: 'UPSC',
          preferredShift: 'Evening (04:00 PM - 08:00 PM)',
        },
      ],
    });

    const candidates = await fetchManagerSeatMatrixCandidates();

    expect(mockApiFetch).toHaveBeenCalledWith(`${MANAGER_SEATS_MATRIX_API.CANDIDATES}?page=1&limit=100`);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      id: 'mem-uuid-1',
      name: 'Priya Sharma',
      smartId: 'LIB-102',
      gender: 'Female',
      preferredShift: 'Evening (04:00 PM - 08:00 PM)',
    });
  });

  it('createManagerMatrixSeat, updateManagerMatrixSeat & swapManagerMatrixSeats forward idempotencyKey', async () => {
    mockApiFetch
      .mockResolvedValueOnce({ success: true, requestId: 'r1', statusCode: 201, message: 'created', data: { id: 'A-99' } })
      .mockResolvedValueOnce({ success: true, requestId: 'r2', statusCode: 200, message: 'updated', data: { id: 'A-99' } })
      .mockResolvedValueOnce({ success: true, requestId: 'r3', statusCode: 200, message: 'swapped', data: { id: 'A-99' } });

    await createManagerMatrixSeat({ seatCode: 'A-99', wing: 'AC Hall A', status: 'FREE' }, 'idem-create-1');
    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SEATS_MATRIX_API.SEAT_CREATE, {
      method: 'POST',
      idempotencyKey: 'idem-create-1',
      body: JSON.stringify({ seatCode: 'A-99', wing: 'AC Hall A', status: 'FREE' }),
    });

    await updateManagerMatrixSeat('seat-uuid-99', { status: 'MAINTENANCE', wing: 'Silent Zone' }, 'idem-upd-1');
    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SEATS_MATRIX_API.SEAT_UPDATE('seat-uuid-99'), {
      method: 'PATCH',
      idempotencyKey: 'idem-upd-1',
      body: JSON.stringify({ status: 'MAINTENANCE', wing: 'Silent Zone' }),
    });

    await swapManagerMatrixSeats({ sourceSeatId: 'seat-uuid-1', targetSeatId: 'seat-uuid-2', reason: 'Noise Complaint' }, 'idem-swap-1');
    expect(mockApiFetch).toHaveBeenCalledWith(MANAGER_SEATS_MATRIX_API.SEAT_SWAP, {
      method: 'POST',
      idempotencyKey: 'idem-swap-1',
      body: JSON.stringify({ sourceSeatId: 'seat-uuid-1', targetSeatId: 'seat-uuid-2', reason: 'Noise Complaint' }),
    });
  });

  it('forwards safe 4xx messages, masks 401/500, allows empty shift allocations, and formats IST dates', async () => {
    mockApiFetch
      .mockResolvedValueOnce({ success: false, requestId: 'r409', statusCode: 409, message: 'Target seat is already occupied for the chosen shift' })
      .mockResolvedValueOnce({ success: false, requestId: 'r401', statusCode: 401, message: 'JWT signature mismatch' })
      .mockResolvedValueOnce({
        success: true, requestId: 'ralloc', statusCode: 200, message: 'ok',
        data: [{ id: 'a1', studentName: 'Riya', smartId: 'S-1', seatNo: 'A-1', shift: '', customSlots: '', lockerNo: '', validFrom: '2026-01-01', validTill: '2026-12-31', daysLeft: 10, status: 'Active' }],
      });

    await expect(fetchManagerSeatsMatrix()).rejects.toThrow('Target seat is already occupied for the chosen shift');
    await expect(fetchManagerSeatsMatrix()).rejects.toThrow('Unable to load seats/shifts/lockers data.');
    const allocs = await fetchManagerSeatMatrixAllocations();
    expect(allocs[0]).toMatchObject({ shift: '', customSlots: '—', lockerNo: '—' });
    expect(formatMatrixLocalIsoDate(new Date('2026-12-31T20:00:00.000Z'))).toBe('2027-01-01');
  });
});
