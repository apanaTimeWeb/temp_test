import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_data/data_export_management',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_data/data_export_management audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_data_export_management.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'EXPORT_MANAGEMENT_ROUTES',
      'EXPORT_MANAGEMENT_URLS',
    ]);

    const api = read('api/superadmin_data_export_management.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).toContain('extractExportManagementArray');
    expect(api).toContain('Unexpected response from export jobs endpoint');
    expect(api).toContain('Unexpected response from export tenants endpoint');
    expect(api).toContain('Unexpected response from export branches endpoint');
    expect(api.split(/\r?\n/).length).toBeLessThanOrEqual(200);

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminDataExportManagementSkeleton');

    const table = read('components/SuperadminDataExportManagementJobQueueTable.tsx');
    expect(table).not.toContain('SuperadminTablePagination');
    expect(table).toContain('SuperadminDataExportManagementPagination');
    expect(table).toContain('scope="col"');

    const hook = read('hooks/useSuperadminDataExportManagement.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('exportIntentRef');
    expect(hook).toContain('cancelKeysRef');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminDataExportManagementMain.tsx');
    expect(main).toContain('SuperadminDataExportManagementSectionBoundary');
  });

  it('removes raw error leaks, z-50 hazards, and bare semantic tokens', () => {
    const errorFile = read('error.tsx');
    expect(errorFile).not.toContain('error.message');

    const modal = read('components/SuperadminDataExportManagementExportModal.tsx');
    expect(modal).not.toContain('z-50');
    expect(modal).toContain('z-30');
    expect(modal).toContain('Escape');
    expect(modal.split(/\r?\n/).length).toBeLessThanOrEqual(300);

    const files = [
      'error.tsx',
      'not-found.tsx',
      'components/SuperadminDataExportManagementMain.tsx',
      'components/SuperadminDataExportManagementJobQueueTable.tsx',
      'components/SuperadminDataExportManagementExportModal.tsx',
      'components/SuperadminDataExportManagementTenantExportCard.tsx',
      'components/SuperadminDataExportManagementBranchExportCard.tsx',
    ];
    for (const rel of files) {
      const src = read(rel);
      expect(src, `${rel} bare text-primary/text-secondary`).not.toMatch(
        /(?<!text-)\btext-(?:primary|secondary)(?!-)\b/,
      );
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
    }

    const urlConfig = read('config/superadmin_data_export_management.url_config.ts');
    expect((urlConfig.match(/encodeURIComponent\(id\)/g) ?? []).length).toBe(2);

    const api = read('api/superadmin_data_export_management.api.ts');
    expect(api).toContain('safeApiError');

    const notFound = read('not-found.tsx');
    expect(notFound).toContain("getTranslations('SUPERADMIN_DATA_EXPORT_MANAGEMENT')");
    expect(notFound).toContain('min-h-11');

    const en = JSON.parse(read('locales/superadmin_data_export_management_en.json')).SUPERADMIN_DATA_EXPORT_MANAGEMENT;
    const hi = JSON.parse(read('locales/superadmin_data_export_management_hi.json')).SUPERADMIN_DATA_EXPORT_MANAGEMENT;
    expect(Object.keys(en).sort()).toEqual(Object.keys(hi).sort());
  });

  it('fixes undefined Tailwind classes, surfaces overviewError, adds scrollLock, safePage, and preserves HTTP error tags', () => {
    const boundary = read('components/SuperadminDataExportManagementSectionBoundary.tsx');
    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('border-danger');
    expect(boundary).toContain('min-h-11');

    const main = read('components/SuperadminDataExportManagementMain.tsx');
    expect(main).toContain('overviewError');

    const table = read('components/SuperadminDataExportManagementJobQueueTable.tsx');
    expect(table).not.toContain('sa-w-');
    expect(table).toContain('role="progressbar"');
    expect(table).toContain('safePage');
    expect(table).toContain('id="export-filter-status"');

    const modal = read('components/SuperadminDataExportManagementExportModal.tsx');
    expect(modal).toContain('useModalScrollLock(isOpen)');

    const pagination = read('components/SuperadminDataExportManagementPagination.tsx');
    expect(pagination).toContain('useId()');

    const api = read('api/superadmin_data_export_management.api.ts');
    expect(api).toContain('ExportManagementRequestError');
  });
});
