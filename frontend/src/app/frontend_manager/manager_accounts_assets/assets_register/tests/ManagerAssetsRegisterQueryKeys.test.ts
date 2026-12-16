import { describe, expect, it } from 'vitest';
import { MANAGER_ASSETS_REGISTER_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.query_keys';

describe('MANAGER_ASSETS_REGISTER_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_ASSETS_REGISTER_QUERY_KEYS.all).toEqual([
      'manager',
      'accounts_assets',
      'assets_register',
    ]);
    expect(MANAGER_ASSETS_REGISTER_QUERY_KEYS.list('lib_202')).toEqual([
      'manager',
      'accounts_assets',
      'assets_register',
      'list',
      'lib_202',
    ]);
    expect(MANAGER_ASSETS_REGISTER_QUERY_KEYS.list(undefined)).toEqual([
      'manager',
      'accounts_assets',
      'assets_register',
      'list',
      'active',
    ]);
  });
});
