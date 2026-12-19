import { MANAGER_ASSETS_REGISTER_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/assets_register/api/manager_assets_register.query_keys';
import { describe, expect, it } from 'vitest';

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

  it('isolates scopedAll and scopedList by tenant, branch, and user', () => {
    expect(
      MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedList({
        tenantId: 't_1',
        branchId: 'b_2',
        userId: 'u_3',
      }),
    ).toEqual(['manager', 'accounts_assets', 'assets_register', 't_1', 'b_2', 'u_3', 'list']);

    expect(MANAGER_ASSETS_REGISTER_QUERY_KEYS.scopedAll(undefined)).toEqual([
      'manager',
      'accounts_assets',
      'assets_register',
      'anon',
      'active',
      'unknown',
    ]);
  });
});
