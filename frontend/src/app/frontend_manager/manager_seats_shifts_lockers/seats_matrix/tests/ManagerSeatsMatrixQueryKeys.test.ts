import { describe, expect, it } from 'vitest';
import { MANAGER_SEATS_MATRIX_QUERY_KEYS } from '../api/manager_seats_matrix.query_keys';

describe('MANAGER_SEATS_MATRIX_QUERY_KEYS', () => {
  it('exposes hierarchical tenant/branch/user-scoped query keys including seatHistoryBySeat', () => {
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.all).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
    ]);
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix({ libraryId: 'lib_505', branchId: 'br_1', userId: 'usr_1' })).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
      'seat-matrix',
      'lib_505',
      'br_1',
      'usr_1',
    ]);
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix(undefined)).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
      'seat-matrix',
      'active',
      'all',
      'anon',
    ]);
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.candidates('lib_505', 'br_2', 'usr_9')).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
      'candidates',
      'lib_505',
      'br_2',
      'usr_9',
    ]);
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.seatHistoryBySeat('seat-1', { libraryId: 'lib_505', branchId: 'br_1', userId: 'usr_1' })).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
      'seat-history',
      'lib_505',
      'br_1',
      'usr_1',
      'seat-1',
    ]);
  });
});
