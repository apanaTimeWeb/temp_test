import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const LEAF = join(
  process.cwd(),
  'src/app/frontend_superadmin/superadmin_data/data_archive_retention',
);

const read = (rel: string) => readFileSync(join(LEAF, rel), 'utf8');

describe('superadmin_data/data_archive_retention audit regressions', () => {
  it('enforces Rule 11 url_config exports, leaf-local boundaries, and intent-scoped idempotency', () => {
    const urlConfig = read('config/superadmin_data_archive_retention.url_config.ts');
    const exports = [...urlConfig.matchAll(/^export\s+const\s+([A-Z0-9_]+)/gm)].map((m) => m[1]);
    expect(exports).toEqual([
      'ARCHIVE_RETENTION_ROUTES',
      'ARCHIVE_RETENTION_URLS',
    ]);

    const api = read('api/superadmin_data_archive_retention.api.ts');
    expect(api).not.toContain('extractSuperadminArray');
    expect(api).toContain('extractArchiveRetentionArray');
    expect(api).toContain('Unexpected response from retention rules endpoint');
    expect(api).toContain('Unexpected response from archived records endpoint');

    const loading = read('loading.tsx');
    expect(loading).not.toContain('SuperadminPageLoader');
    expect(loading).toContain('SuperadminDataArchiveRetentionSkeleton');

    const rulesTable = read('components/SuperadminDataArchiveRetentionRulesTable.tsx');
    expect(rulesTable).not.toContain('SuperadminTablePagination');
    expect(rulesTable).toContain('SuperadminDataArchiveRetentionPagination');
    expect(rulesTable).toContain('scope="col"');

    const catalog = read('components/SuperadminDataArchiveRetentionArchiveCatalog.tsx');
    expect(catalog).not.toContain('SuperadminTablePagination');
    expect(catalog).toContain('SuperadminDataArchiveRetentionPagination');
    expect(catalog).toContain('scope="col"');

    const hook = read('hooks/useSuperadminDataArchiveRetention.ts');
    expect(hook).toContain('scopedOverview');
    expect(hook).toContain('updateRuleIntentRef');
    expect(hook).toContain('legalHoldIntentRef');
    expect(hook).toContain('unarchiveKeysRef');
    expect(hook.split(/\r?\n/).length).toBeLessThanOrEqual(150);

    const main = read('components/SuperadminDataArchiveRetentionMain.tsx');
    expect(main).toContain('SuperadminDataArchiveRetentionSectionBoundary');
  });

  it('removes raw error leaks, z-50 hazards, and bare semantic tokens', () => {
    const errorFile = read('error.tsx');
    expect(errorFile).not.toContain('error.message');

    const modal = read('components/SuperadminDataArchiveRetentionRuleModal.tsx');
    expect(modal).not.toContain('z-50');
    expect(modal).toContain('z-30');
    expect(modal).toContain('Escape');

    const files = [
      'error.tsx',
      'not-found.tsx',
      'components/SuperadminDataArchiveRetentionMain.tsx',
      'components/SuperadminDataArchiveRetentionRulesTable.tsx',
      'components/SuperadminDataArchiveRetentionArchiveCatalog.tsx',
      'components/SuperadminDataArchiveRetentionRuleModal.tsx',
    ];
    for (const rel of files) {
      const src = read(rel);
      expect(src, `${rel} bare text-primary/text-secondary`).not.toMatch(
        /(?<!text-)\btext-(?:primary|secondary)(?!-)\b/,
      );
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
    }

    const urlConfig = read('config/superadmin_data_archive_retention.url_config.ts');
    expect((urlConfig.match(/encodeURIComponent\(id\)/g) ?? []).length).toBe(3);

    const api = read('api/superadmin_data_archive_retention.api.ts');
    expect(api).toContain('safeApiError');

    const notFound = read('not-found.tsx');
    expect(notFound).toContain("getTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION')");
    expect(notFound).toContain('min-h-11');

    const en = JSON.parse(read('locales/superadmin_data_archive_retention_en.json')).SUPERADMIN_DATA_ARCHIVE_RETENTION;
    const hi = JSON.parse(read('locales/superadmin_data_archive_retention_hi.json')).SUPERADMIN_DATA_ARCHIVE_RETENTION;
    expect(Object.keys(en).sort()).toEqual(Object.keys(hi).sort());
  });

  it('fixes border-danger-border, surfaces overviewError, adds scrollLock, safePage, id/name, and status-preserving errors', () => {
    const boundary = read('components/SuperadminDataArchiveRetentionSectionBoundary.tsx');
    const main = read('components/SuperadminDataArchiveRetentionMain.tsx');
    const rulesTable = read('components/SuperadminDataArchiveRetentionRulesTable.tsx');
    const catalog = read('components/SuperadminDataArchiveRetentionArchiveCatalog.tsx');
    const ruleModal = read('components/SuperadminDataArchiveRetentionRuleModal.tsx');
    const confirmModal = read('components/SuperadminDataArchiveRetentionConfirmModal.tsx');
    const pagination = read('components/SuperadminDataArchiveRetentionPagination.tsx');
    const helpers = read('utils/SuperadminDataArchiveRetentionApiHelpers.ts');
    const hook = read('hooks/useSuperadminDataArchiveRetention.ts');

    expect(boundary).not.toContain('border-danger-border');
    expect(boundary).toContain('min-h-11');
    expect(main).toContain('overviewError || rulesError || recordsError');
    expect(rulesTable).toContain('safePage');
    expect(catalog).toContain('safePage');
    expect(catalog).toContain('name="entityType"');
    expect(catalog).toContain('name="storageTier"');
    expect(ruleModal).toContain('useModalScrollLock');
    expect(confirmModal).toContain('useModalScrollLock');
    expect(pagination).toContain('useId()');
    expect(helpers).toContain('ArchiveRetentionRequestError');
    expect(hook).toContain('formatArchiveRetentionErrorTag');
  });
});
