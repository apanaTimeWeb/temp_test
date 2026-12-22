// RESPONSIBILITY: Regression tests for libraries_overview audit repairs (no double-wrapped ApiResponse, zero cross-imports, z-30 modals, motion-safe, scoped keys).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/api/superadmin_libraries_overview.query_keys';
import { extractLibrariesOverviewArray } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewEnvelope';
import { normalizeDirectoryRow } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewMappers';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_libraries/libraries_overview');
const readMod = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

describe('libraries_overview audit regressions', () => {
  it('unwraps canonical ApiResponse envelopes and normalizes directory rows', () => {
    expect(extractLibrariesOverviewArray({ data: { items: [{ id: '1' }] } })).toEqual([{ id: '1' }]);
    expect(extractLibrariesOverviewArray({ data: [{ id: '2' }] })).toEqual([{ id: '2' }]);
    expect(extractLibrariesOverviewArray(null)).toEqual([]);

    const row = normalizeDirectoryRow({ id: 'lib-1', name: 'Apex', city: 'Delhi', status: 'ACTIVE', plan: { tier: 'ENTERPRISE' } });
    expect(row.status).toBe('Active');
    expect(row.plan).toBe('Enterprise');
    expect(row.location).toBe('Delhi');
  });

  it('removes double-wrapped ApiResponse<ApiResponse<unknown>> in api client', () => {
    const apiSrc = readMod('api/superadmin_libraries_overview.api.ts');
    expect(apiSrc).not.toContain('apiFetch<ApiResponse<');
  });

  it('removes cross-imports and enforces z-30 modal stacking and session-scoped query keys', () => {
    expect(readMod('loading.tsx')).not.toContain('SuperadminLoader');
    expect(readMod('hooks/useSuperadminLibrariesOverview.ts')).not.toContain('extractSuperadminArray');
    expect(readMod('hooks/useSuperadminLibrariesOverview.ts')).not.toContain('res.message');
    expect(readMod('hooks/useSuperadminLibrariesOverview.ts')).not.toContain('error.message');
    expect(readMod('components/SuperadminLibrariesOverviewPageClient.tsx')).not.toContain('err.message');
    expect(readMod('components/SuperadminLibrariesOverviewPageClient.tsx')).not.toContain('adminErr.message');
    expect(readMod('components/SuperadminLibrariesOverviewErrorFallback.tsx')).not.toContain('response?.data?.message');
    expect((readMod('config/superadmin_libraries_overview.url_config.ts').match(/encodeURIComponent\(/g) ?? []).length).toBe(7);
    expect(readMod('utils/SuperadminLibrariesOverviewExportUtils.ts')).toContain('^[=+\\-@\\t\\r]');
    expect((readMod('utils/SuperadminLibrariesOverviewExcelUtils.ts').match(/<th scope="col"/g) ?? []).length).toBe(11);
    expect((readMod('utils/SuperadminLibrariesOverviewPrintUtils.ts').match(/<th scope="col"/g) ?? []).length).toBe(9);
    expect(readMod('utils/SuperadminLibrariesOverviewPrintUtils.ts')).toContain('&#39;');
    expect(readMod('not-found.tsx')).toContain('min-h-11');
    expect(readMod('not-found.tsx')).toContain('text-text-secondary');
    const modals = [
      'components/SuperadminLibrariesBranchManagerModal.tsx',
      'components/SuperadminLibrariesCreateAccountModal.tsx',
      'components/SuperadminLibrariesImpersonateModal.tsx',
      'components/SuperadminLibrariesManagerModulesModal.tsx',
      'components/SuperadminLibrariesOverviewPanel.tsx',
    ];
    for (const m of modals) {
      const src = readMod(m);
      expect(src, m).toContain('z-30');
      expect(src, m).not.toContain('z-50');
    }
    expect(
      SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS.scopedList({ tenantId: 't1', branchId: 'b1', userId: 'u1' }, { limit: 100 }),
    ).toEqual(['superadmin', 'superadmin_libraries', 'libraries_overview', 't1', 'b1', 'u1', 'list', { limit: 100 }]);
  });
});
