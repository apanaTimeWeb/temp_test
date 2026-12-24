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

  it('strips raw error leaks, enforces semantic tokens, min-h-11 touch targets, escapeHtml &#39;, and table scope="col"', () => {
    const api = readFileSync(resolve(LEAF_DIR, 'api/superadmin_system_health_overview.api.ts'), 'utf8');
    const hook = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminSystemHealthOverview.ts'), 'utf8');
    const main = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewMain.tsx'), 'utf8');
    const diag = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewDiagnosticsModal.tsx'), 'utf8');
    const releases = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewReleasesControlsCard.tsx'), 'utf8');
    const restart = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewRestartModal.tsx'), 'utf8');
    const fallback = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewErrorFallback.tsx'), 'utf8');
    const boundary = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewSectionBoundary.tsx'), 'utf8');
    const constants = readFileSync(resolve(LEAF_DIR, 'constants/SuperadminSystemHealthOverviewConstants.ts'), 'utf8');
    const table = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewServicesTable.tsx'), 'utf8');
    const exp = readFileSync(resolve(LEAF_DIR, 'utils/SuperadminSystemHealthOverviewExportUtils.ts'), 'utf8');
    const notFound = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');

    expect(api).not.toContain('obj.message');
    expect(hook).not.toContain('healthQuery.error.message');
    expect(hook).not.toContain('err.message');
    expect(hook).toContain('HEALTH_LOAD_ERROR');
    expect(hook).toContain("t('COPY.HEALTH_ACTION_ERROR')");
    expect(main).toContain("t('COPY.HEALTH_LOAD_ERROR')");
    expect(main).toContain('min-h-11');
    expect(diag).not.toContain('err.message');
    expect(releases).not.toContain('err.message');
    expect(restart).not.toContain('err.message');
    expect(fallback).toContain('text-danger-text');
    expect(boundary).toContain('border-danger');
    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('min-h-11');
    expect(constants).toContain("errors: 'text-danger-text'");
    expect(notFound).toContain('min-h-11');
    expect((table.match(/<th scope="col"/g) ?? []).length).toBe(7);
    expect(exp).toContain("&#39;");
    expect((exp.match(/<th scope="col">/g) ?? []).length).toBe(9);
  });

  it('uses only defined semantic Tailwind tokens, delays objectUrl revoke, replaces dynamic sa-w-*, and catches clipboard errors', () => {
    const exp = readFileSync(resolve(LEAF_DIR, 'utils/SuperadminSystemHealthOverviewExportUtils.ts'), 'utf8');
    const diag = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewDiagnosticsModal.tsx'), 'utf8');
    const exportModal = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewExportModal.tsx'), 'utf8');
    const infra = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewInfrastructure.tsx'), 'utf8');
    const net = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewNetworkMetrics.tsx'), 'utf8');
    const row = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthOverviewServicesTableRow.tsx'), 'utf8');
    const constants = readFileSync(resolve(LEAF_DIR, 'constants/SuperadminSystemHealthOverviewConstants.ts'), 'utf8');
    const kill = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSystemHealthKillswitchesConfig.ts'), 'utf8');

    for (const src of [diag, exportModal, infra, net, row, constants, kill]) {
      expect(src).not.toMatch(/\bshadow-card\b/);
      expect(src).not.toMatch(/\bborder-(?:primary|success|warning|danger|info)-border\b/);
      expect(src).not.toMatch(/sa-w-\$\{/);
    }
    expect(exp).toContain('setTimeout(() => URL.revokeObjectURL(url), 1000)');
    expect(diag).toContain('setTimeout(() => URL.revokeObjectURL(url), 1000)');
    expect(exportModal).toContain('.catch(() =>');
  });
});
