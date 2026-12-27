import { describe, expect, it } from 'vitest';
import { MANAGER_SEATS_HISTORY_QUERY_KEYS } from '../api/manager_seats_history.query_keys';

describe('MANAGER_SEATS_HISTORY_QUERY_KEYS', () => {
  it('exposes hierarchical tenant/branch/user/date-scoped query keys', () => {
    expect(MANAGER_SEATS_HISTORY_QUERY_KEYS.all).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_history',
    ]);
    expect(MANAGER_SEATS_HISTORY_QUERY_KEYS.seatHistory({ libraryId: 'lib_404', branchId: 'br_1', userId: 'usr_1' })).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_history',
      'seat-history',
      'lib_404',
      'br_1',
      'usr_1',
    ]);
    expect(MANAGER_SEATS_HISTORY_QUERY_KEYS.seatHistory({ libraryId: 'lib_404', branchId: 'br_1', userId: 'usr_1', dateFrom: '2026-01-01', dateTo: '2026-12-31' })).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_history',
      'seat-history',
      'lib_404',
      'br_1',
      'usr_1',
      '2026-01-01',
      '2026-12-31',
    ]);
    expect(MANAGER_SEATS_HISTORY_QUERY_KEYS.seatHistory(undefined)).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_history',
      'seat-history',
      'active',
      'all',
      'anon',
    ]);
  });
});
