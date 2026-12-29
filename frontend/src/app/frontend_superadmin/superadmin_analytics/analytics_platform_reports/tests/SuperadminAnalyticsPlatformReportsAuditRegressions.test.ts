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
    expect(table).toContain('displayValue');
    expect(table).toContain('onSortChange');

    const formatters = read('utils/SuperadminAnalyticsPlatformReportsFormatters.ts');
    expect(formatters).not.toContain('export { printPlatformReportsRoster }');
    expect(formatters).toContain('escapeExcelHtmlCell');
    expect(formatters).toContain('SAFE_CSS_COLOR_RE');
    expect(formatters.split(/\r?\n/).length).toBeLessThanOrEqual(120);

    const api = read('api/superadmin_analytics_platform_reports.api.ts');
    expect(api).not.toContain("requestId: ''");
    expect(api).toContain('ApiResponseError');
    expect(api).toContain('JSON.stringify({ format, filters })');

    const filterBar = read('components/SuperadminAnalyticsPlatformReportsFilterBar.tsx');
    for (const id of [
      'id="platform-reports-search"',
      'id="platform-reports-date-range"',
      'id="platform-reports-plan"',
      'id="platform-reports-status"',
      'id="platform-reports-payment-status"',
    ]) {
      expect(filterBar, `FilterBar missing ${id}`).toContain(id);
    }

    const tableSrc = read('components/SuperadminAnalyticsPlatformReportsTable.tsx');
    expect(tableSrc).toContain('aria-sort');
    expect(tableSrc).toContain('platform-reports-mobile-cards');

    const scopeSrc = read('utils/SuperadminAnalyticsPlatformReportsScope.ts');
    expect(scopeSrc).toContain("getCurrentUser('superadmin')");
    expect(scopeSrc).not.toContain('localStorage');

    const printSrc = read('utils/SuperadminAnalyticsPlatformReportsPrintUtils.ts');
    expect(printSrc).not.toContain('Multi-Region');
    expect(printSrc).toContain('badge-suspended');

    expect(hook).not.toContain('reportData.items.filter');
    expect(main).not.toContain("error ? t('LOAD_ERROR') : t('LOAD_ERROR')");
    expect(main).toContain('attachModalFocusTrap');
    expect(read('components/SuperadminAnalyticsPlatformReportsExportModal.tsx')).toContain('attachModalFocusTrap');
  });

  it('keeps EN and HI locale keys synchronized with no BOM', () => {
    const enRaw = read('locales/superadmin_analytics_platform_reports_en.json');
    const hiRaw = read('locales/superadmin_analytics_platform_reports_hi.json');
    expect(enRaw.startsWith('\uFEFF')).toBe(false);
    expect(hiRaw.startsWith('\uFEFF')).toBe(false);
    const enKeys = Object.keys(JSON.parse(enRaw).SUPERADMIN_ANALYTICS_PLATFORM_REPORTS).sort();
    const hiKeys = Object.keys(JSON.parse(hiRaw).SUPERADMIN_ANALYTICS_PLATFORM_REPORTS).sort();
    expect(hiKeys).toEqual(enKeys);
    expect(enKeys).toContain('DATE_RANGE_LAST_30_DAYS');
    expect(enKeys).toContain('RETRY_SECTION');
    expect(enKeys).toContain('SORT_BY_ARIA');
    expect(enKeys).toContain('NOT_FOUND_TITLE');
  });

  it('removes raw error leaks, z-50 hazards, and bg-card overlays on modals', () => {
    expect(read('error.tsx')).not.toContain('error?.message');
    expect(read('components/SuperadminAnalyticsPlatformReportsMain.tsx')).not.toContain('error?.message');

    const focusSrc = read('utils/SuperadminAnalyticsPlatformReportsFocus.ts');
    expect(focusSrc).toContain('Escape');
    expect(focusSrc).toContain('Tab');

    for (const rel of [
      'components/SuperadminAnalyticsPlatformReportsMain.tsx',
      'components/SuperadminAnalyticsPlatformReportsExportModal.tsx',
    ]) {
      const src = read(rel);
      expect(src, `${rel} z-50`).not.toContain('z-50');
      expect(src, `${rel} z-30`).toContain('z-30');
      expect(src, `${rel} bg-overlay`).toContain('bg-overlay ');
      expect(src, `${rel} attachModalFocusTrap`).toContain('attachModalFocusTrap');
    }
  });
});
