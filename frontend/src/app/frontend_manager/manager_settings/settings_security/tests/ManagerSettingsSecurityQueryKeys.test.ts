import { describe, expect, it } from 'vitest';
import { MANAGER_SETTINGS_SECURITY_QUERY_KEYS } from '../api/manager_settings_security.query_keys';

describe('MANAGER_SETTINGS_SECURITY_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_SETTINGS_SECURITY_QUERY_KEYS.all).toEqual([
      'manager',
      'settings',
      'settings_security',
    ]);
    expect(MANAGER_SETTINGS_SECURITY_QUERY_KEYS.detail('lib_808')).toEqual([
      'manager',
      'settings',
      'settings_security',
      'detail',
      'lib_808',
    ]);
    expect(MANAGER_SETTINGS_SECURITY_QUERY_KEYS.detail(undefined)).toEqual([
      'manager',
      'settings',
      'settings_security',
      'detail',
      'active',
    ]);
  });
});
