import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_data/data_overview',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_data/data_overview audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and fail-closed API parsing', () => {
    const urlConfig = read('config/superadmin_data_overview.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_DATA_OVERVIEW_ROUTES',
      'SUPERADMIN_DATA_OVERVIEW_API',
    ]);

    const api = read('api/superadmin_data_overview.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).toContain('extractDataOverviewArray');
    expect(api).toContain('safeApiError');
    expect(api).not.toContain('.message ||');
    expect(api).toContain('Malformed activity item received from server');
    expect(api).toContain('Malformed storage breakdown item received from server');

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminDataOverviewSkeleton');

    const feed = read('components/SuperadminDataOverviewActivityFeed.tsx');
    expect(feed).not.toContain('SuperadminTablePagination');
    expect(feed).toContain('SuperadminDataOverviewPagination');
    expect(feed).toContain('scope="col"');

    const hook = read('hooks/useSuperadminDataOverview.ts');
    expect(hook).toContain('scopedMetrics');
    expect(hook).toContain('quickBackupIntentRef');
    expect(hook).toContain('restoreDrillKeyRef');
    expect(hook).toContain("useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY')");
    expect(hook).not.toContain('error?.message');
    expect(hook).not.toContain('res.message');
    expect(hook).not.toContain('data.message');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminDataOverviewMain.tsx');
    expect(main).toContain('SuperadminDataOverviewSectionBoundary');

    const notFound = read('not-found.tsx');
    expect(notFound).toContain("getTranslations('SUPERADMIN_DATA_OVERVIEW_COPY')");
    expect(notFound).toContain('min-h-11');

    const en = JSON.parse(read('locales/superadmin_data_overview_en.json')) as {
      SUPERADMIN_DATA_OVERVIEW_COPY: Record<string, string>;
    };
    const hi = JSON.parse(read('locales/superadmin_data_overview_hi.json')) as {
      SUPERADMIN_DATA_OVERVIEW_COPY: Record<string, string>;
    };
    expect(Object.keys(hi.SUPERADMIN_DATA_OVERVIEW_COPY).sort()).toEqual(
      Object.keys(en.SUPERADMIN_DATA_OVERVIEW_COPY).sort(),
    );
  });

  it('removes opacity modifiers, z-50 hazards, and bare semantic text tokens', () => {
    const modal = read('components/SuperadminDataOverviewQuickBackupModal.tsx');
    expect(modal).not.toContain('z-50');
    expect(modal).toContain('z-30');
    expect(modal).toContain('Escape');

    const files = [
      'error.tsx',
      'not-found.tsx',
      'components/SuperadminDataOverviewMain.tsx',
      'components/SuperadminDataOverviewRpoRtoGauges.tsx',
      'components/SuperadminDataOverviewKpis.tsx',
      'components/SuperadminDataOverviewStorageBreakdown.tsx',
      'components/SuperadminDataOverviewActivityFeed.tsx',
      'components/SuperadminDataOverviewQuickBackupModal.tsx',
    ];

    for (const rel of files) {
      const src = read(rel);
      expect(src, `${rel} opacity modifier`).not.toContain('border-border/30');
      expect(src, `${rel} bare text-primary/text-secondary`).not.toMatch(
        /(?<!text-)\btext-(?:primary|secondary)(?!-)\b/,
      );
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
    }
  });

  it('enforces honest DR states, exact i18n coverage, and Rule 75 ceilings', () => {
    const kpis = read('components/SuperadminDataOverviewKpis.tsx');
    const gauges = read('components/SuperadminDataOverviewRpoRtoGauges.tsx');
    const storage = read('components/SuperadminDataOverviewStorageBreakdown.tsx');
    const feed = read('components/SuperadminDataOverviewActivityFeed.tsx');
    const modal = read('components/SuperadminDataOverviewQuickBackupModal.tsx');
    const en = read('locales/superadmin_data_overview_en.json');

    expect(kpis).toContain('KPI_SINGLE_NODE_BADGE');
    expect(kpis).toContain('KPI_NO_QUOTA');
    expect(gauges).toContain("useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY')");
    expect(gauges).toContain('NO_BACKUP');
    expect(gauges).toContain('NOT_TESTED');
    expect(storage).toContain("useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY')");
    expect(storage).not.toContain('AES-256 Verified');
    expect(feed).toContain('XCircle');
    expect(modal).toContain('MODAL_LOCAL_NOTE');
    expect(modal).not.toContain('Hardware-Accelerated');
    expect(en).not.toContain('"KPI_HA_BADGE": "PostgreSQL HA"');

    for (const src of [kpis, gauges, storage, feed, modal]) {
      expect(src.split(/\r?\n/).length).toBeLessThanOrEqual(300);
    }
  });

  it('fixes undefined Tailwind tokens, adds scrollLock, useId, min-h-11, and preserves HTTP error tags', () => {
    const boundary = read('components/SuperadminDataOverviewSectionBoundary.tsx');
    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('border-danger');
    expect(boundary).toContain('min-h-11');

    const kpis = read('components/SuperadminDataOverviewKpis.tsx');
    expect(kpis).not.toContain('sa-w-');
    expect(kpis).toContain('role="progressbar"');

    const storage = read('components/SuperadminDataOverviewStorageBreakdown.tsx');
    expect(storage).not.toContain('sa-w-');

    const modal = read('components/SuperadminDataOverviewQuickBackupModal.tsx');
    expect(modal).toContain('useModalScrollLock(isOpen)');

    const pagination = read('components/SuperadminDataOverviewPagination.tsx');
    expect(pagination).toContain('useId()');

    const api = read('api/superadmin_data_overview.api.ts');
    expect(api).toContain('DataOverviewRequestError');
  });
});
