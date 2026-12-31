// RESPONSIBILITY: Regression tests for features_overview audit fixes (bundle plan defaults, mod_lockers tier, core dashboard lock, unwired flags, child conflict detection, scoped override count).
import { describe, expect, it } from 'vitest';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import {
  ALL_PORTAL_SUBMODULES,
  defaultStateForModule,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog';
import {
  countScopedOverrides,
  findConflictingChildOverrides,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overrides_helpers';
import type { TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';

describe('features_overview audit fixes', () => {
  it('derives starter/pro/enterprise defaults from minPlanTier on ALL 16 bundles', () => {
    const byId = new Map(ALL_16_LIBRARY_MODULES.map((m) => [m.id, m]));
    expect(byId.get('mod_dashboard')?.isCore).toBe(true);
    expect(byId.get('mod_lockers')?.minPlanTier).toBe('Professional');

    const lockersState = defaultStateForModule(byId.get('mod_lockers')!);
    expect(lockersState.starterPlanAllowed).toBe(false);
    expect(lockersState.professionalPlanAllowed).toBe(true);
    expect(lockersState.enterprisePlanAllowed).toBe(true);

    const apiAccessState = defaultStateForModule(byId.get('mod_api_access')!);
    expect(apiAccessState.starterPlanAllowed).toBe(false);
    expect(apiAccessState.professionalPlanAllowed).toBe(false);
    expect(apiAccessState.enterprisePlanAllowed).toBe(true);

    for (const id of ['mod_export_import', 'mod_api_access']) {
      expect(byId.get(id)?.unwired).toBeFalsy();
      expect(byId.get(id)?.description).toContain('CorePlanCapabilityService');
    }
    expect(byId.get('mod_sms')?.unwired).toBe(true);
    expect(byId.get('mod_sms')?.apiEndpoints).toHaveLength(0);
    for (const id of ['mod_members', 'mod_seats', 'mod_finance', 'mod_attendance']) {
      expect(byId.get(id)?.hasCoreChildren).toBe(true);
      expect(byId.get(id)?.isCore).toBeFalsy();
    }
  });

  it('detects conflicting child overrides and counts scoped overrides accurately', () => {
    const overrides: TenantModuleOverride[] = [
      {
        id: 'ov-1', tenantId: 'lib-a', tenantName: 'Lib A', portalScope: 'MANAGER',
        moduleId: 'manager:lockers-management', moduleName: 'Lockers',
        overrideStatus: 'Force_Enabled', reason: 'test', updatedAt: '2026-12-24T00:00:00Z', updatedBy: 'sa',
      },
      {
        id: 'ov-2', tenantId: 'lib-a', tenantName: 'Lib A', branchId: 'br-1', portalScope: 'ADMIN',
        moduleId: 'admin:lockers-matrix', moduleName: 'Locker Matrix',
        overrideStatus: 'Force_Disabled', reason: 'test', updatedAt: '2026-12-24T00:00:00Z', updatedBy: 'sa',
      },
      {
        id: 'ov-3', tenantId: 'lib-b', tenantName: 'Lib B', portalScope: 'BOTH',
        moduleId: 'mod_accounts', moduleName: 'Accounts',
        overrideStatus: 'Force_Enabled', reason: 'test', updatedAt: '2026-12-24T00:00:00Z', updatedBy: 'sa',
      },
    ];

    const tenantConflicts = findConflictingChildOverrides(overrides, 'lib-a', 'mod_lockers', ALL_PORTAL_SUBMODULES);
    expect(tenantConflicts.map((o) => o.id)).toEqual(['ov-1']);

    const branchConflicts = findConflictingChildOverrides(overrides, 'lib-a', 'mod_lockers', ALL_PORTAL_SUBMODULES, 'br-1');
    expect(branchConflicts.map((o) => o.id)).toEqual(['ov-2']);

    expect(countScopedOverrides(overrides, 'BOTH', 'global', 'all')).toBe(1);
    expect(countScopedOverrides(overrides, 'MANAGER', 'global', 'all')).toBe(1);
    expect(countScopedOverrides(overrides, 'MANAGER', 'lib-a', 'all')).toBe(1);
    expect(countScopedOverrides(overrides, 'MANAGER', 'lib-b', 'all')).toBe(0);
    expect(countScopedOverrides(overrides, 'ADMIN', 'lib-a', 'br-1')).toBe(1);
  });
});
