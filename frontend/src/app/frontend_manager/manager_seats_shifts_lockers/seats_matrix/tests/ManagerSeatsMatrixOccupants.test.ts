import { describe, expect, it } from 'vitest';
import {
  findShiftAllocationForShift,
  getDistinctSeatOccupants,
  seatMatchesSearchQuery,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixOccupants';
import type { SeatData } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/types/ManagerSeatsMatrixTypes';

const SHARED_SEAT: SeatData = {
  id: '102',
  status: 'occupied',
  student: 'Sahil kumar',
  smartId: 'LAK-0531',
  shift: 'Noon Shift + Afternoon Shift',
  shiftAllocations: {
    'Noon Shift': { student: 'Sahil kumar', smartId: 'LAK-0531', expiry: '2026-09-16', status: 'occupied' },
    'Afternoon Shift': { student: 'Abhay kumar', smartId: 'LAK-0592', expiry: '2026-10-08', status: 'occupied' },
  },
};

const FULL_DAY_AND_SPECIFIC_SEAT: SeatData = {
  id: '49',
  status: 'occupied',
  student: 'Adarsh kumar',
  smartId: 'LAK-0073',
  shift: 'Full Day Shift + Noon Shift + Afternoon Shift',
  shiftAllocations: {
    'Full Day Shift': { student: 'Fruity kishore', smartId: 'LAK-1004', status: 'occupied' },
    'Noon Shift': { student: 'Adarsh kumar', smartId: 'LAK-0073', status: 'occupied' },
    'Afternoon Shift': { student: 'Adarsh kumar', smartId: 'LAK-0073', status: 'occupied' },
  },
};

describe('ManagerSeatsMatrixOccupants', () => {
  it('deduplicates distinct students while keeping each student paired with their own shifts', () => {
    const occs = getDistinctSeatOccupants(SHARED_SEAT);
    expect(occs).toHaveLength(2);
    expect(occs[0]).toMatchObject({ student: 'Sahil kumar', smartId: 'LAK-0531', shifts: ['Noon Shift'] });
    expect(occs[1]).toMatchObject({ student: 'Abhay kumar', smartId: 'LAK-0592', shifts: ['Afternoon Shift'] });

    const seat49 = getDistinctSeatOccupants(FULL_DAY_AND_SPECIFIC_SEAT);
    expect(seat49).toHaveLength(2);
    expect(seat49.find((o) => o.smartId === 'LAK-0073')?.shifts).toEqual(['Noon Shift', 'Afternoon Shift']);
    expect(seat49.find((o) => o.smartId === 'LAK-1004')?.shifts).toEqual(['Full Day Shift']);
  });

  it('prefers exact shift match over Full Day fallback', () => {
    const noonMatch = findShiftAllocationForShift(FULL_DAY_AND_SPECIFIC_SEAT, 'Noon Shift');
    expect(noonMatch?.[1]?.student).toBe('Adarsh kumar');
    const eveningMatch = findShiftAllocationForShift(FULL_DAY_AND_SPECIFIC_SEAT, 'Evening Shift');
    expect(eveningMatch?.[1]?.student).toBe('Fruity kishore');
  });

  it('matches search queries against secondary occupants and smart IDs', () => {
    expect(seatMatchesSearchQuery(SHARED_SEAT, 'abhay')).toBe(true);
    expect(seatMatchesSearchQuery(SHARED_SEAT, 'LAK-0592')).toBe(true);
    expect(seatMatchesSearchQuery(SHARED_SEAT, 'Afternoon')).toBe(true);
    expect(seatMatchesSearchQuery(SHARED_SEAT, 'nonexistent')).toBe(false);
  });
});
