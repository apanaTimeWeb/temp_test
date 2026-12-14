import { describe, expect, it } from 'vitest';
import { MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS } from '../api/manager_lockers_management.query_keys';

describe('MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all).toEqual([
      'manager',
      'seats_shifts_lockers',
      'lockers_management',
    ]);
    expect(MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.list('lib_303')).toEqual([
      'manager',
      'seats_shifts_lockers',
      'lockers_management',
      'list',
      'lib_303',
    ]);
    expect(MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.list(undefined)).toEqual([
      'manager',
      'seats_shifts_lockers',
      'lockers_management',
      'list',
      'active',
    ]);
  });
});
