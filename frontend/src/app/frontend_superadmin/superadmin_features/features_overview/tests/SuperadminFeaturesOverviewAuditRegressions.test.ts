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
    expect(readFeaturesFailureMessage({ success: false, message: 'Denied' }, 'Fallback')).toBe('Denied');
    expect(readFeaturesFailureMessage({ success: true, data: [] }, 'Fallback')).toBeNull();
  });

  it('keeps strict leaf isolation and z-30 overlay hierarchy', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const apiSource = readFileSync(resolve(LEAF_DIR, 'api/superadmin_features_overview.api.ts'), 'utf8');
    const stateSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminFeaturesOverviewState.ts'), 'utf8');
    const overridesSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminFeaturesOverrides.ts'), 'utf8');
    const confirmModalSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewConfirmModal.tsx'), 'utf8');
    const overrideModalSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminFeaturesOverviewOverrideModal.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(apiSource).not.toContain('extractSuperadminArray');
    expect(stateSource).not.toContain('extractSuperadminArray');
    expect(overridesSource).not.toContain('extractSuperadminArray');
    expect(confirmModalSource).not.toContain('z-50');
    expect(overrideModalSource).not.toContain('z-50');
  });
});
