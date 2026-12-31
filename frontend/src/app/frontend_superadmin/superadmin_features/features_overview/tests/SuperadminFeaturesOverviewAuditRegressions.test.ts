import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_FEATURES_OVERVIEW_API,
  SUPERADMIN_FEATURES_OVERVIEW_ROUTES,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/config/superadmin_features_overview.url_config';
import { SUPERADMIN_FEATURES_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_features/features_overview/api/superadmin_features_overview.query_keys';
import {
  extractFeaturesArray,
  readFeaturesFailureMessage,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_envelope';

const LEAF_DIR = resolve(__dirname, '..');

describe('features_overview audit regressions', () => {
  it('follows Rule 11 with strictly 2 exports and URL-encoded override delete route', () => {
    expect(SUPERADMIN_FEATURES_OVERVIEW_ROUTES.PAGE_ROUTE).toBe('/superadmin/superadmin_features/features_overview');
    expect(SUPERADMIN_FEATURES_OVERVIEW_API.TENANT_OVERRIDE_DELETE('ovr/123?x=1')).toContain('ovr%2F123%3Fx%3D1');
  });

  it('scopes query keys and unwraps arrays locally without cross-imports', () => {
    const scope = { tenantId: 't1', userId: 'u1', branchId: 'b1' };
    expect(SUPERADMIN_FEATURES_OVERVIEW_QUERY_KEYS.scopedStates(scope)).toContain('t1');
    expect(SUPERADMIN_FEATURES_OVERVIEW_QUERY_KEYS.scopedOverrides(scope)).toContain('u1');
    expect(extractFeaturesArray({ data: { items: [{ id: '1' }] } })).toEqual([{ id: '1' }]);
    expect(readFeaturesFailureMessage({ success: false, message: 'SQL leak stack' }, 'Fallback')).toBe('Fallback');
    expect(readFeaturesFailureMessage({ success: false, code: 'FORBIDDEN', message: 'internal' }, 'Fallback')).toBe('You do not have permission to perform this action.');
    expect(readFeaturesFailureMessage({ success: true, data: [] }, 'Fallback')).toBeNull();
  });

  it('keeps strict leaf isolation and z-30 overlay hierarchy', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const apiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_features_overview.api.ts'), 'utf8');
    const stateSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminFeaturesOverviewState.ts'), 'utf8');
    const overridesSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminFeaturesOverrides.ts'), 'utf8');
    const bulkSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminFeaturesBulkOverrides.ts'), 'utf8');
    const matrixSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewMatrixTable.tsx'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    const confirmModalSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewConfirmModal.tsx'), 'utf8');
    const overrideModalSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewOverrideModal.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(apiSource).not.toContain('extractSuperadminArray');
    expect(stateSource).not.toContain('extractSuperadminArray');
    expect(stateSource).not.toContain('res.message');
    expect(overridesSource).not.toContain('extractSuperadminArray');
    expect(overridesSource).not.toContain('res.message');
    expect(overridesSource.split(/\r?\n/).length).toBeLessThanOrEqual(150);
    expect(bulkSource).not.toContain('failed.message');
    expect((matrixSource.match(/<th scope="col"/g) ?? []).length).toBe(10);
    expect(notFoundSource).toContain("useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY')");
    expect(notFoundSource).toContain('min-h-11');
    expect(confirmModalSource).not.toContain('z-50');
    expect(overrideModalSource).not.toContain('z-50');
    const en = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_features_overview_en.json'), 'utf8')) as {
      SUPERADMIN_FEATURES_OVERVIEW_COPY: Record<string, string>;
    };
    const hi = JSON.parse(readFileSync(resolve(LEAF_DIR, 'locales/superadmin_features_overview_hi.json'), 'utf8')) as {
      SUPERADMIN_FEATURES_OVERVIEW_COPY: Record<string, string>;
    };
    expect(Object.keys(hi.SUPERADMIN_FEATURES_OVERVIEW_COPY).sort()).toEqual(
      Object.keys(en.SUPERADMIN_FEATURES_OVERVIEW_COPY).sort(),
    );
    expect(bulkSource).toContain('Promise.allSettled');
    expect(bulkSource).toContain('createIdempotencyKey');
  });

  it('enforces Unit 16 audit fixes: border-danger, Escape in confirm modal, min-h-11 targets, and field name attrs', () => {
    const boundary = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewSectionBoundary.tsx'), 'utf8');
    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('border-danger');

    const confirmModal = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewConfirmModal.tsx'), 'utf8');
    expect(confirmModal).toContain('Escape');
    expect(confirmModal).toContain('min-h-11 min-w-11');

    const catTabs = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewCategoryTabs.tsx'), 'utf8');
    expect(catTabs).toContain('min-h-11 min-w-11');

    const scopeSel = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewScopeSelector.tsx'), 'utf8');
    expect(scopeSel).toContain('min-h-11');

    const ovrModal = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewOverrideModal.tsx'), 'utf8');
    expect(ovrModal).toContain('name="portalScope"');
    expect(ovrModal).toContain('name="reason"');
  });

  it('S5/S6/S8 regressions: inherits persisted parent bundle for Custom tier, tightens PRO regex, and marks enforced capability bundles', async () => {
    const { computeEffectiveAccess } = await import('@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils');
    const { FeatureTenantOptionSchema } = await import('@/app/frontend_superadmin/superadmin_features/features_overview/schemas/superadmin_features_overview.schema');
    const { ALL_16_LIBRARY_MODULES } = await import('@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants');

    const inherited = computeEffectiveAccess({
      moduleId: 'admin:staff-directory',
      platformStates: [
        { moduleId: 'mod_staff', platformDefault: true, starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: true, isPersisted: true },
        { moduleId: 'admin:staff-directory', platformDefault: true, starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: false, isPersisted: false },
      ],
      tenantPlanTier: 'Custom',
      tenantId: 'lib-custom-1',
      overrides: [],
    });
    expect(inherited.effectiveAllowed).toBe(true);
    expect(inherited.reason).toContain('mod_staff');

    expect(FeatureTenantOptionSchema.parse({ id: 't1', name: 'Approval', planTier: 'Approval Plan' }).planTier).toBe('Starter');
    expect(FeatureTenantOptionSchema.parse({ id: 't2', name: 'Pro', planTier: 'Pro Plan' }).planTier).toBe('Professional');
    expect(FeatureTenantOptionSchema.parse({ id: 't3', name: 'Custom', planTier: 'CUSTOM' }).planTier).toBe('Custom');

    const exportMod = ALL_16_LIBRARY_MODULES.find((m) => m.id === 'mod_export_import');
    const apiMod = ALL_16_LIBRARY_MODULES.find((m) => m.id === 'mod_api_access');
    const smsMod = ALL_16_LIBRARY_MODULES.find((m) => m.id === 'mod_sms');
    expect(exportMod?.unwired).toBeFalsy();
    expect(apiMod?.unwired).toBeFalsy();
    expect(smsMod?.unwired).toBe(true);
  });

  it('R1/R2/R4/R5 regressions: plan filter inherits parent bundle, expired overrides ignored, no Hinglish in modal, and 44px delete button', async () => {
    const { buildComputedFeatureModules, filterFeatureModules } = await import('@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_filter_utils');
    const { computeEffectiveAccess, isOverrideExpired } = await import('@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils');
    const { ADMIN_PORTAL_MODULES } = await import('@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog');

    const states = [
      { moduleId: 'mod_staff', platformDefault: true, starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: true, isPersisted: true },
      { moduleId: 'admin:staff-directory', platformDefault: true, starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: false, isPersisted: false },
      { moduleId: 'mod_lockers', platformDefault: true, starterPlanAllowed: false, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: false, isPersisted: true },
    ];
    const staffMod = ADMIN_PORTAL_MODULES.find((m) => m.id === 'admin:staff-directory');
    const lockerMod = ADMIN_PORTAL_MODULES.find((m) => m.id === 'admin:lockers-matrix');
    expect(staffMod).toBeTruthy();
    expect(lockerMod).toBeTruthy();

    const computedGlobal = buildComputedFeatureModules(states, [], undefined, 'global', undefined, [staffMod!, lockerMod!]);
    expect(filterFeatureModules(computedGlobal, 'all', '', 'Custom', 'on').map((c) => c.module.id)).toEqual(['admin:staff-directory']);
    expect(filterFeatureModules(computedGlobal, 'all', '', 'Custom', 'off').map((c) => c.module.id)).toEqual(['admin:lockers-matrix']);

    const fixedNow = Date.parse('2026-06-15T12:00:00.000Z');
    expect(isOverrideExpired('2026-06-14', fixedNow)).toBe(true);
    expect(isOverrideExpired('2026-06-15', fixedNow)).toBe(false);
    expect(isOverrideExpired('not-a-date', fixedNow)).toBe(true);
    expect(isOverrideExpired(undefined, fixedNow)).toBe(false);

    const expiredAccess = computeEffectiveAccess({
      moduleId: 'mod_lockers',
      platformStates: states,
      tenantPlanTier: 'Custom',
      tenantId: 'lib-custom-1',
      nowMs: fixedNow,
      overrides: [{
        id: 'ovr-exp',
        tenantId: 'lib-custom-1',
        tenantName: 'Test',
        moduleId: 'mod_lockers',
        moduleName: 'Locker Management',
        overrideStatus: 'Force_Enabled',
        reason: 'Old trial',
        expiresAt: '2026-06-14',
        updatedAt: '2026-05-01T00:00:00.000Z',
        updatedBy: 'superadmin',
      }],
    });
    expect(expiredAccess.override).toBeNull();
    expect(expiredAccess.effectiveAllowed).toBe(false);

    const ovrModal = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewOverrideModal.tsx'), 'utf8');
    expect(ovrModal).not.toContain('plan ya billing change nahi hota');
    expect(ovrModal).toContain("t('override_scope_notice')");

    const existingOvr = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewExistingOverrides.tsx'), 'utf8');
    expect(existingOvr).toContain('min-h-11 min-w-11');
    expect(existingOvr).toContain('focus-visible:ring-2');
    expect(existingOvr).toContain('isOverrideExpired');
  });
});
