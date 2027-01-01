import { describe, expect, it } from 'vitest';
import {
  adminSeatMatchesSearchQuery,
  findAdminShiftAllocation,
  getAdminSeatOccupants,
} from '@/app/frontend_admin/admin_seats/seats_matrix/utils/adminSeatsMatrixOccupants';
import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';

const SHARED_ADMIN_SEAT: AdminSeatMatrixSeatMatrixViewModel = {
  id: '102',
  status: 'occupied',
  student: 'Sahil kumar',
  smartId: 'LAK-0531',
  phone: '8228824761',
  shift: 'Noon Shift',
  shiftAllocations: {
    'Noon Shift': { studentName: 'Sahil kumar', memberCode: 'LAK-0531', phone: '8228824761', shiftName: 'Noon Shift', occupancyStatus: 'occupied' },
    'Afternoon Shift': { studentName: 'Abhay kumar', memberCode: 'LAK-0592', phone: '9580181697', shiftName: 'Afternoon Shift', lockerCode: '77', occupancyStatus: 'expired' },
  },
};

const FULL_DAY_ADMIN_SEAT: AdminSeatMatrixSeatMatrixViewModel = {
  id: '49',
  status: 'occupied',
  student: 'Adarsh kumar',
  smartId: 'LAK-0073',
  shiftAllocations: {
    'Full Day Shift': { studentName: 'Fruity kishore', memberCode: 'LAK-1004', shiftName: 'Full Day Shift', occupancyStatus: 'occupied' },
    'Noon Shift': { studentName: 'Adarsh kumar', memberCode: 'LAK-0073', shiftName: 'Noon Shift', occupancyStatus: 'occupied' },
    'Afternoon Shift': { studentName: 'Adarsh kumar', memberCode: 'LAK-0073', shiftName: 'Afternoon Shift', occupancyStatus: 'occupied' },
  },
};

describe('adminSeatsMatrixOccupants', () => {
  it('returns every distinct student with their own shift(s) and locker/phone metadata', () => {
    const occs = getAdminSeatOccupants(SHARED_ADMIN_SEAT);
    expect(occs).toHaveLength(2);
    expect(occs[0]).toMatchObject({ student: 'Sahil kumar', smartId: 'LAK-0531', shifts: ['Noon Shift'] });
    expect(occs[1]).toMatchObject({ student: 'Abhay kumar', smartId: 'LAK-0592', locker: '77', status: 'expired', shifts: ['Afternoon Shift'] });
  });

  it('prefers exact shift match before Full Day fallback', () => {
    expect(findAdminShiftAllocation(FULL_DAY_ADMIN_SEAT, 'Noon Shift')?.[1].studentName).toBe('Adarsh kumar');
    expect(findAdminShiftAllocation(FULL_DAY_ADMIN_SEAT, 'Morning Shift')?.[1].studentName).toBe('Fruity kishore');
  });

  it('matches search queries across secondary occupants, smart IDs, phones, and shifts', () => {
    expect(adminSeatMatchesSearchQuery(SHARED_ADMIN_SEAT, 'abhay')).toBe(true);
    expect(adminSeatMatchesSearchQuery(SHARED_ADMIN_SEAT, '9580181697')).toBe(true);
    expect(adminSeatMatchesSearchQuery(SHARED_ADMIN_SEAT, 'LAK-0592')).toBe(true);
    expect(adminSeatMatchesSearchQuery(SHARED_ADMIN_SEAT, 'unknown-xyz')).toBe(false);
  });
});
