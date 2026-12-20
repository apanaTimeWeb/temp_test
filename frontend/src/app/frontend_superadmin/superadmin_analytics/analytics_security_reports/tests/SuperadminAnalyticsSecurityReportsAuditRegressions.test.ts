import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_analytics/analytics_security_reports',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_analytics/analytics_security_reports audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_analytics_security_reports.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTES',
      'SUPERADMIN_ANALYTICS_SECURITY_REPORTS_API',
    ]);

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminAnalyticsSecurityReportsSkeleton');

    const hook = read('hooks/useSuperadminAnalyticsSecurityReports.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('exportIntentRef');
    expect(hook).toContain('300');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminAnalyticsSecurityReportsMain.tsx');
    expect(main).toContain('SuperadminAnalyticsSecurityReportsSectionBoundary');

    const table = read('components/SuperadminAnalyticsSecurityReportsTable.tsx');
    expect(table).toContain('scope="col"');
    expect(table).toContain('displayValue');
    expect(table).toContain('onSortChange');
    expect(table).toContain('onReset={onResetFilters}');

    const formatters = read('utils/SuperadminAnalyticsSecurityReportsFormatters.ts');
    expect(formatters).not.toContain('export { printSecurityReportsRoster }');
    expect(formatters).toContain('escapeExcelHtmlCell');

    const api = read('api/superadmin_analytics_security_reports.api.ts');
    expect(api).not.toContain('req-security-reports');
    expect(api).not.toContain('req-sec-exp-001');

    const constants = read('constants/SuperadminAnalyticsSecurityReportsConstants.ts');
    expect(constants).not.toContain('SECURITY_PLAN_OPTIONS');

    expect(main).toContain('onResetFilters={resetFilters}');
    expect(main).not.toContain("error ? t('LOAD_ERROR') : t('LOAD_ERROR')");
  });

  it('keeps EN and HI locale keys synchronized with no BOM', () => {
    const enRaw = read('locales/superadmin_analytics_security_reports_en.json');
    const hiRaw = read('locales/superadmin_analytics_security_reports_hi.json');
    expect(enRaw.startsWith('\uFEFF')).toBe(false);
    expect(hiRaw.startsWith('\uFEFF')).toBe(false);
    const enKeys = Object.keys(JSON.parse(enRaw).SUPERADMIN_ANALYTICS_SECURITY_REPORTS).sort();
    const hiKeys = Object.keys(JSON.parse(hiRaw).SUPERADMIN_ANALYTICS_SECURITY_REPORTS).sort();
    expect(hiKeys).toEqual(enKeys);
    expect(enKeys).toContain('DATE_RANGE_THIS_MONTH');
    expect(enKeys).toContain('RETRY_SECTION');
    expect(enKeys).toContain('SORT_BY_ARIA');
    expect(enKeys).toContain('NOT_FOUND_TITLE');
  });

  it('removes raw error leaks, z-50 hazards, and bg-card overlays on modals', () => {
    expect(read('error.tsx')).not.toContain('error.message');
    expect(read('components/SuperadminAnalyticsSecurityReportsMain.tsx')).not.toContain('error?.message');

    for (const rel of [
      'components/SuperadminAnalyticsSecurityReportsDetailModal.tsx',
      'components/SuperadminAnalyticsSecurityReportsExportModal.tsx',
    ]) {
      const src = read(rel);
      expect(src, `${rel} z-50`).not.toContain('z-50');
      expect(src, `${rel} z-30`).toContain('z-30');
      expect(src, `${rel} bg-overlay`).toContain('bg-overlay ');
      expect(src, `${rel} Escape`).toContain('Escape');
    }
  });
});
