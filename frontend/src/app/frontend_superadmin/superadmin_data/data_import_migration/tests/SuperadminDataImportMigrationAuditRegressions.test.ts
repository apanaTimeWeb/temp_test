import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_data/data_import_migration',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_data/data_import_migration audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_data_import_migration.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'IMPORT_MIGRATION_ROUTES',
      'IMPORT_MIGRATION_URLS',
    ]);
    expect((urlConfig.match(/encodeURIComponent\(batchId\)/g) ?? []).length).toBe(2);

    const normalizers = read('utils/SuperadminDataImportMigrationNormalizers.ts');
    expect(normalizers).toContain('safeApiError');
    expect(normalizers).not.toContain('.message ||');

    const api = read('api/superadmin_data_import_migration.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).toContain('extractImportMigrationArray');
    expect(api).toContain('Unexpected response from import batches endpoint');
    expect(api).toContain('Unexpected response from import libraries endpoint');
    expect(api.split(/\r?\n/).length).toBeLessThanOrEqual(200);

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminDataImportMigrationSkeleton');

    const table = read('components/SuperadminDataImportMigrationHistoryTable.tsx');
    expect(table).not.toContain('SuperadminTablePagination');
    expect(table).toContain('SuperadminDataImportMigrationPagination');
    expect(table).toContain('scope="col"');

    const wizard = read('components/SuperadminDataImportMigrationUploadWizard.tsx');
    expect(wizard).toContain('extractImportFileRows');
    expect(wizard.split(/\r?\n/).length).toBeLessThanOrEqual(300);

    const hook = read('hooks/useSuperadminDataImportMigration.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('preflightIntentRef');
    expect(hook).toContain('commitIntentRef');
    expect(hook).toContain('rollbackKeysRef');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminDataImportMigrationMain.tsx');
    expect(main).toContain('SuperadminDataImportMigrationSectionBoundary');

    const notFound = read('not-found.tsx');
    expect(notFound).toContain("getTranslations('SUPERADMIN_DATA_IMPORT_MIGRATION')");
    expect(notFound).toContain('min-h-11');

    const en = JSON.parse(read('locales/superadmin_data_import_migration_en.json')) as {
      SUPERADMIN_DATA_IMPORT_MIGRATION: Record<string, string>;
    };
    const hi = JSON.parse(read('locales/superadmin_data_import_migration_hi.json')) as {
      SUPERADMIN_DATA_IMPORT_MIGRATION: Record<string, string>;
    };
    expect(Object.keys(hi.SUPERADMIN_DATA_IMPORT_MIGRATION).sort()).toEqual(
      Object.keys(en.SUPERADMIN_DATA_IMPORT_MIGRATION).sort(),
    );
  });

  it('removes raw error leaks, opacity modifiers, unsafe motion, and bare semantic tokens', () => {
    const errorFile = read('error.tsx');
    expect(errorFile).not.toContain('error.message');

    const files = [
      'error.tsx',
      'not-found.tsx',
      'components/SuperadminDataImportMigrationMain.tsx',
      'components/SuperadminDataImportMigrationUploadWizard.tsx',
      'components/SuperadminDataImportMigrationHistoryTable.tsx',
      'components/SuperadminDataImportMigrationValidationCard.tsx',
    ];
    for (const rel of files) {
      const src = read(rel);
      expect(src, `${rel} opacity modifier`).not.toContain('border-border/30');
      expect(src, `${rel} unsafe spin`).not.toMatch(/(?<!motion-safe:)animate-spin/);
      expect(src, `${rel} bare text-primary/text-secondary`).not.toMatch(
        /(?<!text-)\btext-(?:primary|secondary)(?!-)\b/,
      );
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
    }
  });

  it('fixes border-danger-border, surfaces overviewError, adds id/name/useId, and preserves HTTP error tags', () => {
    const boundary = read('components/SuperadminDataImportMigrationSectionBoundary.tsx');
    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('border-danger');
    expect(boundary).toContain('min-h-11');

    const main = read('components/SuperadminDataImportMigrationMain.tsx');
    expect(main).toContain('overviewError');

    const table = read('components/SuperadminDataImportMigrationHistoryTable.tsx');
    expect(table).toContain('id="import-filter-tenant"');
    expect(table).toContain('id="import-filter-status"');

    const pagination = read('components/SuperadminDataImportMigrationPagination.tsx');
    expect(pagination).toContain('useId()');

    const wizard = read('components/SuperadminDataImportMigrationUploadWizard.tsx');
    expect(wizard).toContain('htmlFor="import-file-input"');

    const normalizers = read('utils/SuperadminDataImportMigrationNormalizers.ts');
    expect(normalizers).toContain('ImportMigrationRequestError');
  });
});
