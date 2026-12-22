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
    expect(table).toContain('displayValue(');
    expect(table).toContain('aria-sort=');
    expect(table).toContain('onReset={onResetFilters}');

    const api = read('api/superadmin_analytics_usage_reports.api.ts');
    expect(api).not.toContain('req-usage-reports');
    expect(api).not.toContain('req-usage-exp-001');

    const formatters = read('utils/SuperadminAnalyticsUsageReportsFormatters.ts');
    expect(formatters).not.toContain('export { printUsageReportsRoster }');
    expect(formatters).toContain('escapeExcelCell');
    expect(formatters).toContain('^[=+\\-@\\t\\r]');

    const printUtils = read('utils/SuperadminAnalyticsUsageReportsPrintUtils.ts');
    expect(printUtils).toContain("replaceAll(\"'\", '&#39;')");

    const constants = read('constants/SuperadminAnalyticsUsageReportsConstants.ts');
    expect(constants).not.toContain('Starter Library');
    expect(constants).toContain('DATE_RANGE_THIS_MONTH');

    const schemas = read('schemas/superadmin_analytics_usage_reports.schemas.ts');
    expect(schemas).toContain('totalApiCalls30d');
    expect(schemas).toContain('totalStorageUsedGb');
    expect(schemas).toContain('generatedAt');

    expect(hook).toContain('handleSortChange');
    expect(hook).toContain('clearTimeout(searchDebounceRef.current)');
    expect(main).not.toContain("error ? t('LOAD_ERROR') : t('LOAD_ERROR')");
    expect(read('not-found.tsx')).toContain("getTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS')");
    expect(read('components/SuperadminAnalyticsUsageReportsSkeleton.tsx')).toContain("useTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS')");
    expect(read('components/SuperadminAnalyticsUsageReportsFilterBar.tsx')).toContain("t('FILTER_SEARCH_ARIA')");
    expect(read('components/SuperadminAnalyticsUsageReportsFilterBar.tsx')).toContain("t('FILTER_COUNT_LIBRARIES')");

    const enKeys = Object.keys(
      (JSON.parse(read('locales/superadmin_analytics_usage_reports_en.json')) as { SUPERADMIN_ANALYTICS_USAGE_REPORTS: Record<string, string> })
        .SUPERADMIN_ANALYTICS_USAGE_REPORTS,
    ).sort();
    const hiKeys = Object.keys(
      (JSON.parse(read('locales/superadmin_analytics_usage_reports_hi.json')) as { SUPERADMIN_ANALYTICS_USAGE_REPORTS: Record<string, string> })
        .SUPERADMIN_ANALYTICS_USAGE_REPORTS,
    ).sort();
    expect(enKeys).toEqual(hiKeys);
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

    const exportModal = read('components/SuperadminAnalyticsUsageReportsExportModal.tsx');
    expect(exportModal).toContain('if (!isExporting) onClose()');
    expect(exportModal).toContain('disabled={isExporting}');
    expect(exportModal).toContain('SuperadminAnalyticsUsageReportsPrintUtils');
  });
});
