import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_analytics/analytics_billing_reports audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_analytics_billing_reports.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTES',
      'SUPERADMIN_ANALYTICS_BILLING_REPORTS_API',
    ]);

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminAnalyticsBillingReportsSkeleton');

    const hook = read('hooks/useSuperadminAnalyticsBillingReports.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('exportIntentRef');
    expect(hook).toContain('300');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminAnalyticsBillingReportsMain.tsx');
    expect(main).toContain('SuperadminAnalyticsBillingReportsSectionBoundary');

    const table = read('components/SuperadminAnalyticsBillingReportsTable.tsx');
    expect(table).toContain('scope="col"');
    expect(table).toContain('displayValue');
    expect(table).toContain('onSortChange');

    const formatters = read('utils/SuperadminAnalyticsBillingReportsFormatters.ts');
    expect(formatters).not.toContain('export { printBillingReportsRoster }');
    expect(formatters).toContain('KWD: 1000');
    expect(formatters).toContain('escapeExcelHtmlCell');

    const api = read('api/superadmin_analytics_billing_reports.api.ts');
    expect(api).not.toContain("requestId: ''");

    expect(hook).not.toContain('reportData.items.filter');
    expect(main).toContain('onResetFilters={resetFilters}');
    expect(main).not.toContain("error ? t('LOAD_ERROR') : t('LOAD_ERROR')");
  });

  it('keeps EN and HI locale keys synchronized with no BOM', () => {
    const enRaw = read('locales/superadmin_analytics_billing_reports_en.json');
    const hiRaw = read('locales/superadmin_analytics_billing_reports_hi.json');
    expect(enRaw.startsWith('\uFEFF')).toBe(false);
    expect(hiRaw.startsWith('\uFEFF')).toBe(false);
    const enKeys = Object.keys(JSON.parse(enRaw).SUPERADMIN_ANALYTICS_BILLING_REPORTS).sort();
    const hiKeys = Object.keys(JSON.parse(hiRaw).SUPERADMIN_ANALYTICS_BILLING_REPORTS).sort();
    expect(hiKeys).toEqual(enKeys);
    expect(enKeys).toContain('DATE_RANGE_LAST_30_DAYS');
    expect(enKeys).toContain('RETRY_SECTION');
    expect(enKeys).toContain('SORT_BY_ARIA');
  });

  it('removes raw error leaks, z-50 hazards, and bg-card overlays on modals', () => {
    expect(read('error.tsx')).not.toContain('error?.message');
    expect(read('components/SuperadminAnalyticsBillingReportsMain.tsx')).not.toContain('error?.message');

    for (const rel of [
      'components/SuperadminAnalyticsBillingReportsDetailModal.tsx',
      'components/SuperadminAnalyticsBillingReportsExportModal.tsx',
    ]) {
      const src = read(rel);
      expect(src, `${rel} z-50`).not.toContain('z-50');
      expect(src, `${rel} z-30`).toContain('z-30');
      expect(src, `${rel} bg-overlay`).toContain('bg-overlay ');
      expect(src, `${rel} focus trap`).toContain('attachModalFocusTrap');
    }
    expect(read('utils/SuperadminAnalyticsBillingReportsFocus.ts')).toContain('Escape');
    expect(read('utils/SuperadminAnalyticsBillingReportsFocus.ts')).toContain('Tab');
  });
});
