import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SUPERADMIN_BRANCHES_OVERVIEW_API,
  SUPERADMIN_BRANCHES_OVERVIEW_ROUTES,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/config/superadmin_branches_overview.url_config';
import { SUPERADMIN_BRANCHES_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.query_keys';
import { extractBranchesArray } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_envelope';
import {
  buildBranchUpdatePayload,
  mapLibraryLookupRows,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_mappers';

const root = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_branches/branches_overview');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

describe('branches_overview audit regressions', () => {
  it('enforces Rule 11 two-export url_config and encodes dynamic path params', () => {
    const urlConfigSrc = read('config/superadmin_branches_overview.url_config.ts');
    const exports = urlConfigSrc.match(/^export\s+const\s+\w+/gm) ?? [];
    expect(exports).toHaveLength(2);
    expect(SUPERADMIN_BRANCHES_OVERVIEW_ROUTES.SUPERADMIN_BRANCHES_OVERVIEW_URLS.BRANCHES_LIST).toBe(
      '/superadmin/superadmin_branches/branches_overview',
    );
    expect(SUPERADMIN_BRANCHES_OVERVIEW_API.auditLogs('a/b')).toBe('/api/v1/superadmin/branches/a%2Fb/audit-logs');
    expect(SUPERADMIN_BRANCHES_OVERVIEW_API.update('a/b')).toBe('/api/v1/superadmin/branches/a%2Fb');
    expect(SUPERADMIN_BRANCHES_OVERVIEW_API.updateStatus('a/b')).toBe('/api/v1/superadmin/branches/a%2Fb/status');
  });

  it('removes cross-imports and barrel re-exports', () => {
    const hookSrc = read('hooks/useSuperadminBranchesOverview.ts');
    const loadingSrc = read('loading.tsx');
    const utilsSrc = read('utils/superadmin_branches_overview_utils.ts');
    expect(hookSrc).not.toContain('extractSuperadminArray');
    expect(hookSrc).toContain('useQuery');
    expect(loadingSrc).not.toContain('SuperadminPageLoader');
    expect(loadingSrc).toContain('SuperadminBranchesOverviewListSkeleton');
    expect(utilsSrc).not.toContain('export { printSuperadminBranchesRoster }');
    expect(utilsSrc).not.toContain('export { buildSuperadminBranchesExcel');
  });

  it('extracts envelopes locally and maps library/update payloads cleanly', () => {
    expect(extractBranchesArray({ success: true, data: { items: [{ id: '1' }] } })).toEqual([{ id: '1' }]);
    expect(extractBranchesArray(null)).toBeNull();
    expect(mapLibraryLookupRows([{ id: 'lib-1', libraryName: 'Main', maxBranches: 5, branches: 2 }])).toEqual([
      { id: 'lib-1', name: 'Main', plan: 'Pro', maxBranchesAllowed: 5, currentBranchCount: 2 },
    ]);
    expect(buildBranchUpdatePayload({ name: '  North  ', capacity: 120 })).toEqual({ name: 'North', capacity: 120 });
  });

  it('uses session-scoped query keys, server-confirmed mutations, z-30 overlays, and section boundaries', () => {
    const scope = { tenantId: 't-1', branchId: 'b-1', userId: 'u-1' };
    expect(SUPERADMIN_BRANCHES_OVERVIEW_QUERY_KEYS.scopedList(scope, { limit: 100 })).toEqual([
      'superadmin',
      'superadmin_branches',
      'branches_overview',
      't-1',
      'b-1',
      'u-1',
      'list',
      { limit: 100 },
    ]);
    const mutationsSrc = read('hooks/useSuperadminBranchesOverviewMutations.ts');
    const pageSrc = read('components/SuperadminBranchesOverviewPageClient.tsx');
    const editSrc = read('components/SuperadminBranchesOverviewEditModal.tsx');
    const transferSrc = read('components/SuperadminBranchesOverviewTransferManagerModal.tsx');
    const suspendSrc = read('components/SuperadminBranchesOverviewSuspendModal.tsx');
    expect(mutationsSrc).toContain('intentKeysRef');
    expect(mutationsSrc).not.toContain('const previousBranches = branches;');
    expect(pageSrc).toContain('SuperadminBranchesOverviewSectionBoundary');
    expect(pageSrc).not.toContain('z-40');
    expect(editSrc).not.toContain('z-40');
    expect(transferSrc).not.toContain('z-40');
    expect(suspendSrc).not.toContain('z-40');
    expect(suspendSrc).toContain('htmlFor="suspend-branch-reason"');
    expect(transferSrc).toContain('aria-label="Close transfer manager dialog"');
    expect(transferSrc).toContain('zodResolver');
    expect(read('components/SuperadminBranchesOverviewHeader.tsx')).toContain("useTranslations('SUPERADMIN_BRANCHES.OVERVIEW')");
    expect(read('components/SuperadminBranchesOverviewHeader.tsx')).toContain("aria-label={t('EXPORT_CSV_LABEL')}");
    expect(read('components/SuperadminBranchesOverviewKpiCards.tsx')).toContain("useTranslations('SUPERADMIN_BRANCHES.OVERVIEW')");
    expect(read('components/SuperadminBranchesOverviewFilterBar.tsx')).toContain("aria-label={t('CLEAR_SEARCH')}");
    expect(read('components/SuperadminBranchesOverviewCreateModal.tsx')).toContain('aria-label="Close create branch dialog"');
  });
});
