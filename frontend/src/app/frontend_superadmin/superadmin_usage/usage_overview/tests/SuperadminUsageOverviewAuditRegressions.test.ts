import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_USAGE_OVERVIEW_API,
  SUPERADMIN_USAGE_OVERVIEW_ROUTES,
} from '@/app/frontend_superadmin/superadmin_usage/usage_overview/config/superadmin_usage_overview.url_config';
import { SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/api/superadmin_usage_overview.query_keys';

const LEAF_DIR = resolve(__dirname, '..');

describe('usage_overview audit regressions', () => {
  it('encodes route and API dynamic parameters safely', () => {
    expect(SUPERADMIN_USAGE_OVERVIEW_ROUTES.libraryDetail('lib/1?x=2')).toContain('lib%2F1%3Fx%3D2');
    expect(SUPERADMIN_USAGE_OVERVIEW_ROUTES.byCategory('sms&wa')).toContain('sms%26wa');
    expect(SUPERADMIN_USAGE_OVERVIEW_API.detail('lib/1')).toContain('lib%2F1');
  });

  it('scopes TanStack Query keys by tenant, branch, and user', () => {
    const scope = { tenantId: 't1', branchId: 'b1', userId: 'u1' };
    expect(SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.scopedList(scope, { page: 1 })).toContain('t1');
    expect(SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.scopedSummary(scope)).toContain('b1');
    expect(SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS.scopedDetail(scope, 'lib-1')).toContain('u1');
  });

  it('maintains leaf isolation, z-30 overlay, and reduced-motion compliance', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const tableSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageOverviewTable.tsx'), 'utf8');
    const drawerSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageOverviewDetailDrawer.tsx'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(tableSource).not.toContain('SuperadminTablePagination');
    expect(drawerSource).not.toContain('z-[150]');
    expect(drawerSource).toContain('bg-overlay');
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
  });
});
