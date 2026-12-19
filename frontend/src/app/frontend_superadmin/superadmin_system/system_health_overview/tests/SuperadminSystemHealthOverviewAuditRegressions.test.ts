import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/api/superadmin_system_health_overview.query_keys';

const LEAF_DIR = resolve(__dirname, '..');

describe('system_health_overview audit regressions', () => {
  it('scopes TanStack Query keys by tenant, branch, and user', () => {
    const scope = { tenantId: 't1', branchId: 'b1', userId: 'u1' };
    expect(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_QUERY_KEYS.scopedList(scope, { scope: 'overview' })).toContain('t1');
    expect(SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_QUERY_KEYS.scopedDetail(scope, 'node-1')).toContain('u1');
  });

  it('enforces leaf isolation, z-30 modal overlays, and clean semantic tokens', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const sectionsSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewDashboardSections.tsx'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    const pageSource = readFileSync(resolve(LEAF_DIR, 'page.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(sectionsSource).not.toContain('border-border/');
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
    expect(pageSource).not.toMatch(/(?<!text-)text-secondary\b/);
    for (const file of [
      'components/SuperadminSystemHealthOverviewDiagnosticsModal.tsx',
      'components/SuperadminSystemHealthOverviewExportModal.tsx',
      'components/SuperadminSystemHealthOverviewInspectModal.tsx',
      'components/SuperadminSystemHealthOverviewRestartModal.tsx',
    ]) {
      const src = readFileSync(resolve(LEAF_DIR, file), 'utf8');
      expect(src).not.toContain('z-50');
      expect(src).toContain('aria-modal="true"');
    }
  });
});
