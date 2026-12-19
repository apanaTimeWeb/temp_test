// RESPONSIBILITY: Regression tests for dashboard_overview audit repairs (no fake 100% health score, scoped query keys, zero cross-imports, section boundaries).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.query_keys';
import { buildDashboardOverviewKpis } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/utils/SuperadminDashboardOverviewSelectors';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_dashboard/dashboard_overview');
const readMod = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

describe('dashboard_overview audit regressions', () => {
  it('renders en-dash when systemHealthScore is omitted instead of faking 100%', () => {
    const cards = buildDashboardOverviewKpis({}, 'en-IN');
    const health = cards.find((c) => c.title === 'System Health Score');
    expect(health?.value).toBe('—');

    const populated = buildDashboardOverviewKpis({ systemHealthScore: 98 }, 'en-IN');
    expect(populated.find((c) => c.title === 'System Health Score')?.value).toBe('98%');
  });

  it('namespaces query keys by tenant/branch/user session scope', () => {
    expect(
      SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS.scopedOverview(
        { tenantId: 't1', branchId: 'b1', userId: 'u1' },
        '7d',
      ),
    ).toEqual(['superadmin', 'superadmin_dashboard', 'dashboard_overview', 't1', 'b1', 'u1', '7d']);
  });

  it('removes SuperadminLoader cross-import and wraps telemetry sections in error boundaries', () => {
    const loadingSrc = readMod('loading.tsx');
    expect(loadingSrc).not.toContain('SuperadminLoader');
    expect(loadingSrc).toContain('SuperadminDashboardOverviewListSkeleton');

    const mainSrc = readMod('components/SuperadminDashboardOverviewMain.tsx');
    expect(mainSrc).toContain('SuperadminDashboardOverviewSectionBoundary');
    expect(mainSrc).not.toMatch(/(?<!text-)text-secondary/);
    expect(mainSrc).toContain('COPY.LIVE_TELEMETRY');
  });
});
