import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_data/data_backup_operations',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_data/data_backup_operations audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_data_backup_operations.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'SUPERADMIN_DATA_BACKUP_OPERATIONS_ROUTES',
      'SUPERADMIN_DATA_BACKUP_OPERATIONS_API',
    ]);

    const api = read('api/superadmin_data_backup_operations.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).toContain('extractBackupOperationsArray');
    expect(api).toContain('missing authoritative snapshot ID');
    expect(api.split(/\r?\n/).length).toBeLessThanOrEqual(200);

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminDataBackupOperationsSkeleton');

    const table = read('components/SuperadminDataBackupOperationsSchedulesTable.tsx');
    expect(table).not.toContain('SuperadminTablePagination');
    expect(table).toContain('SuperadminDataBackupOperationsPagination');
    expect(table).toContain('scope="col"');

    const hook = read('hooks/useSuperadminDataBackupOperations.ts');
    expect(hook).toContain('scopedSchedules');
    expect(hook).toContain('createIntentRef');
    expect(hook).toContain('updateIntentRef');
    expect(hook).toContain('toggleKeysRef');
    expect(hook).toContain('fullBackupIntentRef');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminDataBackupOperationsMain.tsx');
    expect(main).toContain('SuperadminDataBackupOperationsSectionBoundary');
  });

  it('removes z-50 hazards and bare semantic text tokens across modals and boundaries', () => {
    const fullModal = read('components/SuperadminDataBackupOperationsFullBackupModal.tsx');
    const schedModal = read('components/SuperadminDataBackupOperationsScheduleModal.tsx');
    expect(fullModal).not.toContain('z-50');
    expect(fullModal).toContain('z-30');
    expect(fullModal).toContain('Escape');
    expect(schedModal).not.toContain('z-50');
    expect(schedModal).toContain('z-30');
    expect(schedModal).toContain('Escape');

    const files = [
      'error.tsx',
      'not-found.tsx',
      'components/SuperadminDataBackupOperationsMain.tsx',
      'components/SuperadminDataBackupOperationsFullSnapshotCard.tsx',
      'components/SuperadminDataBackupOperationsSchedulesTable.tsx',
      'components/SuperadminDataBackupOperationsFullBackupModal.tsx',
      'components/SuperadminDataBackupOperationsScheduleModal.tsx',
    ];
    for (const rel of files) {
      const src = read(rel);
      expect(src, `${rel} bare text-primary/text-secondary`).not.toMatch(
        /(?<!text-)\btext-(?:primary|secondary)(?!-)\b/,
      );
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
    }

    const urlConfig = read('config/superadmin_data_backup_operations.url_config.ts');
    expect((urlConfig.match(/encodeURIComponent\(id\)/g) ?? []).length).toBe(4);

    const api = read('api/superadmin_data_backup_operations.api.ts');
    expect(api).toContain('safeApiError');

    const hook = read('hooks/useSuperadminDataBackupOperations.ts');
    expect(hook).not.toContain('schedulesQuery.error?.message');
    expect(hook).not.toContain('throw new Error(res.message)');

    const notFound = read('not-found.tsx');
    expect(notFound).toContain("getTranslations('SUPERADMIN_DATA_BACKUP_OPERATIONS_COPY')");
    expect(notFound).toContain('min-h-11');

    const en = JSON.parse(read('locales/superadmin_data_backup_operations_en.json')).SUPERADMIN_DATA_BACKUP_OPERATIONS_COPY;
    const hi = JSON.parse(read('locales/superadmin_data_backup_operations_hi.json')).SUPERADMIN_DATA_BACKUP_OPERATIONS_COPY;
    expect(Object.keys(en).sort()).toEqual(Object.keys(hi).sort());
  });

  it('preserves HTTP error metadata, modal scroll lock, debounce, safePage, and valid Tailwind border tokens', () => {
    const boundary = read('components/SuperadminDataBackupOperationsSectionBoundary.tsx');
    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('border-danger');
    expect(boundary).toContain('min-h-11');

    const api = read('api/superadmin_data_backup_operations.api.ts');
    expect(api).toContain('BackupOperationsRequestError');
    expect(api).toContain('toRequestError');
    expect(api).not.toContain('throw new Error(safeApiError');

    const table = read('components/SuperadminDataBackupOperationsSchedulesTable.tsx');
    expect(table).toContain('safePage');
    expect(table).toContain('300');
    expect(table).toContain('id="backup-schedules-search"');

    const scheduleModal = read('components/SuperadminDataBackupOperationsScheduleModal.tsx');
    expect(scheduleModal).toContain('useModalScrollLock(isOpen)');
    expect(scheduleModal).toContain('htmlFor="schedule-name"');
    expect(scheduleModal).toContain('htmlFor="schedule-storage-target"');
    expect(scheduleModal).toContain('htmlFor="schedule-encryption"');

    const fullModal = read('components/SuperadminDataBackupOperationsFullBackupModal.tsx');
    expect(fullModal).toContain('useModalScrollLock(isOpen)');
    expect(fullModal).toContain('LOCAL_DISK only');

    const pagination = read('components/SuperadminDataBackupOperationsPagination.tsx');
    expect(pagination).toContain('useId()');
  });
});
