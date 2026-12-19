import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_analytics/analytics_platform_reports audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_analytics_platform_reports.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTES',
      'SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_API',
    ]);

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminAnalyticsPlatformReportsSkeleton');

    const hook = read('hooks/useSuperadminAnalyticsPlatformReports.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('exportIntentRef');
    expect(hook).toContain('300');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminAnalyticsPlatformReportsMain.tsx');
    expect(main).toContain('SuperadminAnalyticsPlatformReportsSectionBoundary');

    const table = read('components/SuperadminAnalyticsPlatformReportsTable.tsx');
    expect(table).toContain('scope="col"');
  });

  it('removes raw error leaks, z-50 hazards, and bg-card overlays on modals', () => {
    expect(read('error.tsx')).not.toContain('error?.message');
    expect(read('components/SuperadminAnalyticsPlatformReportsMain.tsx')).not.toContain('error?.message');

    for (const rel of [
      'components/SuperadminAnalyticsPlatformReportsMain.tsx',
      'components/SuperadminAnalyticsPlatformReportsExportModal.tsx',
    ]) {
      const src = read(rel);
      expect(src, `${rel} z-50`).not.toContain('z-50');
      expect(src, `${rel} z-30`).toContain('z-30');
      expect(src, `${rel} bg-overlay`).toContain('bg-overlay ');
      expect(src, `${rel} Escape`).toContain('Escape');
    }
  });
});
