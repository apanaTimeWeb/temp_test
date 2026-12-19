import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_analytics/analytics_usage_reports audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_analytics_usage_reports.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTES',
      'SUPERADMIN_ANALYTICS_USAGE_REPORTS_API',
    ]);

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminAnalyticsUsageReportsSkeleton');

    const hook = read('hooks/useSuperadminAnalyticsUsageReports.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('exportIntentRef');
    expect(hook).toContain('300');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminAnalyticsUsageReportsMain.tsx');
    expect(main).toContain('SuperadminAnalyticsUsageReportsSectionBoundary');

    const table = read('components/SuperadminAnalyticsUsageReportsTable.tsx');
    expect(table).toContain('scope="col"');
  });

  it('removes raw error leaks, z-50 hazards, and bg-card overlays on modals', () => {
    expect(read('error.tsx')).not.toContain('error?.message');
    expect(read('components/SuperadminAnalyticsUsageReportsMain.tsx')).not.toContain('error?.message');

    for (const rel of [
      'components/SuperadminAnalyticsUsageReportsDetailModal.tsx',
      'components/SuperadminAnalyticsUsageReportsExportModal.tsx',
    ]) {
      const src = read(rel);
      expect(src, `${rel} z-50`).not.toContain('z-50');
      expect(src, `${rel} z-30`).toContain('z-30');
      expect(src, `${rel} bg-overlay`).toContain('bg-overlay ');
      expect(src, `${rel} Escape`).toContain('Escape');
    }
  });
});
