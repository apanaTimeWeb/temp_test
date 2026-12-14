import { describe, expect, it } from 'vitest';
import { MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS } from '../api/manager_settings_branch_info.query_keys';

describe('MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.all).toEqual([
      'manager',
      'settings',
      'settings_branch_info',
    ]);
    expect(MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.detail('lib_606')).toEqual([
      'manager',
      'settings',
      'settings_branch_info',
      'detail',
      'lib_606',
    ]);
    expect(MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS.detail(undefined)).toEqual([
      'manager',
      'settings',
      'settings_branch_info',
      'detail',
      'active',
    ]);
  });
});
