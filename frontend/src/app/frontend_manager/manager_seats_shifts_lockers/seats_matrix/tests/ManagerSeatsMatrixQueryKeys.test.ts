import { describe, expect, it } from 'vitest';
import { MANAGER_SEATS_MATRIX_QUERY_KEYS } from '../api/manager_seats_matrix.query_keys';

describe('MANAGER_SEATS_MATRIX_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.all).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
    ]);
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix('lib_505')).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
      'seat-matrix',
      'lib_505',
    ]);
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.seatMatrix(undefined)).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
      'seat-matrix',
      'active',
    ]);
    expect(MANAGER_SEATS_MATRIX_QUERY_KEYS.candidates('lib_505')).toEqual([
      'manager',
      'seats_shifts_lockers',
      'seats_matrix',
      'candidates',
      'lib_505',
    ]);
  });
});
