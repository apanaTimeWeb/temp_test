import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_data/data_restore_operations',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_data/data_restore_operations audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_data_restore_operations.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_DATA_RESTORE_OPERATIONS_ROUTES',
      'SUPERADMIN_DATA_RESTORE_OPERATIONS_API',
    ]);
    expect(urlConfig).toContain('encodeURIComponent(id)');

    const api = read('api/superadmin_data_restore_operations.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).toContain('extractRestoreOperationsArray');
    expect(api).toContain('safeApiError');
    expect(api).not.toContain('.message ||');
    expect(api).toContain('Malformed backup snapshot record received from server');
    expect(api).toContain('Malformed restore drill record received from server');

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminDataRestoreOperationsSkeleton');

    const table = read('components/SuperadminDataRestoreOperationsSnapshotsTable.tsx');
    expect(table).not.toContain('SuperadminTablePagination');
    expect(table).toContain('SuperadminDataRestoreOperationsPagination');
    expect(table).toContain('scope="col"');

    const hook = read('hooks/useSuperadminDataRestoreOperations.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('restoreIntentRef');
    expect(hook).toContain('drillIntentRef');
    expect(hook).toContain('checksumKeysRef');
    expect(hook).toContain("useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS')");
    expect(hook).toContain('300');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminDataRestoreOperationsMain.tsx');
    expect(main).toContain('SuperadminDataRestoreOperationsSectionBoundary');

    const notFound = read('not-found.tsx');
    expect(notFound).toContain("getTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS')");
    expect(notFound).toContain('min-h-11');

    const en = JSON.parse(read('locales/superadmin_data_restore_operations_en.json')) as {
      SUPERADMIN_DATA_RESTORE_OPERATIONS: Record<string, string>;
    };
    const hi = JSON.parse(read('locales/superadmin_data_restore_operations_hi.json')) as {
      SUPERADMIN_DATA_RESTORE_OPERATIONS: Record<string, string>;
    };
    expect(Object.keys(hi.SUPERADMIN_DATA_RESTORE_OPERATIONS).sort()).toEqual(
      Object.keys(en.SUPERADMIN_DATA_RESTORE_OPERATIONS).sort(),
    );
  });

  it('removes raw error leaks, opacity modifiers, z-50 hazards, unsafe motion, and bare tokens', () => {
    const errorFile = read('error.tsx');
    expect(errorFile).not.toContain('error.message');

    const modal = read('components/SuperadminDataRestoreOperationsRestoreModal.tsx');
    expect(modal).not.toContain('z-50');
    expect(modal).toContain('z-30');
    expect(modal).toContain('Escape');

    const files = [
      'error.tsx',
      'not-found.tsx',
      'components/SuperadminDataRestoreOperationsMain.tsx',
      'components/SuperadminDataRestoreOperationsSandboxDrillCard.tsx',
      'components/SuperadminDataRestoreOperationsSnapshotsTable.tsx',
      'components/SuperadminDataRestoreOperationsRestoreModal.tsx',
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

  it('enforces Unit 15 audit fixes: border-danger, error tagging, surfaced errors, scroll lock, a11y ids, and 44px targets', () => {
    const boundary = read('components/SuperadminDataRestoreOperationsSectionBoundary.tsx');
    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('border-danger');
    expect(boundary).toContain('min-h-11');

    const api = read('api/superadmin_data_restore_operations.api.ts');
    expect(api).toContain('RestoreOperationsRequestError');
    const hook = read('hooks/useSuperadminDataRestoreOperations.ts');
    expect(hook).toContain('formatRestoreErrorTag');

    const main = read('components/SuperadminDataRestoreOperationsMain.tsx');
    expect(main).toContain('overviewError');
    expect(main).toContain('drillsError');
    expect(main).toContain('min-h-11');

    const modal = read('components/SuperadminDataRestoreOperationsRestoreModal.tsx');
    expect(modal).toContain('useModalScrollLock(isOpen)');

    const table = read('components/SuperadminDataRestoreOperationsSnapshotsTable.tsx');
    expect(table).toContain('id="restore-snapshots-search"');
    expect(table).toContain('min-h-11 min-w-11');

    const pagination = read('components/SuperadminDataRestoreOperationsPagination.tsx');
    expect(pagination).toContain('useId()');
    expect(pagination).toContain('htmlFor={rowsSelectId}');
  });
});
