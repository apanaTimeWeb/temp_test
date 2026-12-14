import { describe, expect, it } from 'vitest';
import { MANAGER_SEATS_HISTORY_QUERY_KEYS } from '../api/manager_seats_history.query_keys';

describe('MANAGER_SEATS_HISTORY_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_SEATS_HISTORY_QUERY_KEYS.all).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_history',
    ]);
    expect(MANAGER_SEATS_HISTORY_QUERY_KEYS.seatHistory('lib_404')).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_history',
      'seat-history',
      'lib_404',
    ]);
    expect(MANAGER_SEATS_HISTORY_QUERY_KEYS.seatHistory(undefined)).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_history',
      'seat-history',
      'active',
    ]);
  });
});
