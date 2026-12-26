import { describe, expect, it } from 'vitest';
import { MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS } from '../api/manager_lockers_management.query_keys';

describe('MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS', () => {
  it('exposes hierarchical tenant/branch/user-scoped query keys', () => {
    expect(MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.all).toEqual([
      'manager',
      'seats_shifts_lockers',
      'lockers_management',
    ]);
    expect(MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.list({ libraryId: 'lib_303', branchId: 'br_1', userId: 'usr_1' })).toEqual([
      'manager',
      'seats_shifts_lockers',
      'lockers_management',
      'list',
      'lib_303',
      'br_1',
      'usr_1',
    ]);
    expect(MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.list(undefined)).toEqual([
      'manager',
      'seats_shifts_lockers',
      'lockers_management',
      'list',
      'active',
      'all',
      'anon',
    ]);
    expect(MANAGER_LOCKERS_MANAGEMENT_QUERY_KEYS.policy({ libraryId: 'lib_303', branchId: 'br_1', userId: 'usr_1' })).toEqual([
      'manager',
      'seats_shifts_lockers',
      'lockers_management',
      'policy',
      'lib_303',
      'br_1',
      'usr_1',
    ]);
  });
});
