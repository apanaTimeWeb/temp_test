import { describe, expect, it } from 'vitest';
import { MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/api/manager_assets_maintenance.query_keys';

describe('MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS', () => {
  it('exposes hierarchical, library-scoped query keys', () => {
    expect(MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.all).toEqual([
      'manager',
      'accounts_assets',
      'assets_maintenance',
    ]);
    expect(MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.list('lib_101')).toEqual([
      'manager',
      'accounts_assets',
      'assets_maintenance',
      'list',
      'lib_101',
    ]);
    expect(MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.list(undefined)).toEqual([
      'manager',
      'accounts_assets',
      'assets_maintenance',
      'list',
      'active',
    ]);
    expect(MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.assets('lib_101')).toEqual([
      'manager',
      'accounts_assets',
      'assets_maintenance',
      'assets',
      'lib_101',
    ]);
    expect(MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS.assets(undefined)).toEqual([
      'manager',
      'accounts_assets',
      'assets_maintenance',
      'assets',
      'active',
    ]);
  });
});
