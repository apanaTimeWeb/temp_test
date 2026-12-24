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
  normalizeBranchRecord,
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
      { id: 'lib-1', name: 'Main', plan: 'STARTER', maxBranchesAllowed: 5, currentBranchCount: 2 },
    ]);
    expect(buildBranchUpdatePayload({ name: '  North  ', capacity: 120 })).toEqual({ name: 'North', capacity: 120 });
    expect(buildBranchUpdatePayload({ name: 'North', phone: '  ', email: '', address: '', pinCode: '   ' })).toEqual({
      name: 'North',
      address: null,
      pinCode: null,
      phone: null,
      email: null,
    });
    const normalized = normalizeBranchRecord({
      id: 'br-1',
      name: 'Main Campus',
      capacity: 120,
      configuredSeats: 6,
      activeMembers: 4,
      memberDuesMinor: '50000',
    });
    expect(normalized.memberDues).toBe(500);
    expect(normalized.configuredSeats).toBe(6);
    expect(normalized.activeMembers).toBe(4);
    expect(normalized.adminName).toBe('');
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
    const suspendSrc = read('components/SuperadminBranchesOverviewSuspendModal.tsx');
    expect(mutationsSrc).toContain('intentKeysRef');
    expect(mutationsSrc).toContain("extra?.forceOverride ? 'override' : 'std'");
    expect(mutationsSrc).toContain('onBranchQuotaChange');
    expect(mutationsSrc).toContain('target.memberDuesMinor');
    expect(mutationsSrc).not.toContain('const previousBranches = branches;');
    expect(pageSrc).toContain('SuperadminBranchesOverviewSectionBoundary');
    expect(pageSrc).toContain('SuperadminBranchesOverviewDuplicateModal');
    expect(pageSrc).toContain('BranchesOverviewRequestError');
    expect(pageSrc).toContain("t('LOAD_ERROR_403')");
    expect(pageSrc).toContain('z-50');
    expect(pageSrc).not.toContain('BR-CLONE-');
    expect(pageSrc).not.toContain('z-40');
    expect(editSrc).not.toContain('z-40');
    expect(editSrc).not.toContain('surface-elevated');
    expect(editSrc).not.toContain('text-muted');
    expect(suspendSrc).not.toContain('z-40');
    expect(suspendSrc).toContain('htmlFor="suspend-branch-reason"');
    expect(suspendSrc).toContain('createPortal');
    expect(suspendSrc).toContain('useModalScrollLock');
    expect(read('components/SuperadminBranchesOverviewActivityModal.tsx')).toContain('createPortal');
    expect(read('components/SuperadminBranchesOverviewActivityModal.tsx')).toContain('role="dialog"');
    expect(read('components/SuperadminBranchesOverviewCloseSafetyModal.tsx')).toContain('id="superadmin-branch-close-notes"');
    expect(read('components/SuperadminBranchesOverviewCloseSafetyModal.tsx')).toContain('aria-labelledby="superadmin-branch-close-title"');
    expect(read('components/SuperadminBranchesOverviewActionButtons.tsx')).toContain('aria-label={`View full profile for ${branch.name}`}');
    expect(read('components/SuperadminBranchesOverviewFilterBar.tsx')).toContain('id="branches-overview-search"');
    expect(read('components/SuperadminBranchesOverviewFilterBar.tsx')).toContain('id="branches-overview-status"');
    expect(read('components/SuperadminBranchesOverviewSemanticTable.tsx')).toContain('id="branches-overview-page-size"');
    expect(read('components/SuperadminBranchesOverviewSemanticTable.tsx')).toContain('aria-current={activePage === i ? \'page\' : undefined}');
    expect(read('components/SuperadminBranchesOverviewSemanticTable.tsx')).not.toContain('surface-elevated');
    expect(read('components/SuperadminBranchesOverviewSemanticTable.tsx')).not.toContain('text-muted');
    expect(read('components/SuperadminBranchesOverviewHeader.tsx')).toContain("useTranslations('SUPERADMIN_BRANCHES.OVERVIEW')");
    expect(read('components/SuperadminBranchesOverviewHeader.tsx')).toContain("aria-label={t('EXPORT_CSV_LABEL')}");
    expect(read('components/SuperadminBranchesOverviewKpiCards.tsx')).toContain("useTranslations('SUPERADMIN_BRANCHES.OVERVIEW')");
    expect(read('components/SuperadminBranchesOverviewFilterBar.tsx')).toContain("aria-label={t('CLEAR_SEARCH')}");
    expect(read('components/SuperadminBranchesOverviewCreateModal.tsx')).toContain('aria-label="Close create branch dialog"');
  });

  it('blocks raw error.message/err.message leaks and enforces export/print/a11y/i18n hygiene', async () => {
    const pageSrc = read('components/SuperadminBranchesOverviewPageClient.tsx');
    const mutationsSrc = read('hooks/useSuperadminBranchesOverviewMutations.ts');
    const hookSrc = read('hooks/useSuperadminBranchesOverview.ts');
    const tableSrc = read('components/SuperadminBranchesOverviewSemanticTable.tsx');
    const printSrc = read('utils/superadmin_branches_overview_print_utils.ts');
    const notFoundSrc = read('not-found.tsx');
    const routePageSrc = read('page.tsx');

    expect(pageSrc).not.toMatch(/error\.message|err\.message/);
    expect(mutationsSrc).not.toMatch(/err\.message|error\.message/);
    expect(hookSrc).not.toContain('throw new Error(res.message');

    expect(tableSrc).toContain('aria-sort=');
    expect(tableSrc).toContain('displayValue');
    expect(tableSrc).not.toContain('bg-primary-subtle border-b');
    expect((tableSrc.match(/scope="col"/g) ?? []).length).toBe(7);

    expect(printSrc).toContain("replaceAll(\"'\", '&#39;')");
    expect(printSrc).toContain('locale = ');

    expect(notFoundSrc).toContain("getTranslations('SUPERADMIN_BRANCHES.OVERVIEW')");
    expect(notFoundSrc).toContain('min-h-11');
    expect(routePageSrc).toContain("getTranslations('SUPERADMIN_BRANCHES.OVERVIEW')");

    const { escapeExcelCell } = await import(
      '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_export_utils'
    );
    expect(escapeExcelCell('=1+1')).toBe('&#39;=1+1');
    expect(escapeExcelCell('+cmd')).toBe('&#39;+cmd');
    expect(escapeExcelCell('@SUM(A1)')).toBe('&#39;@SUM(A1)');
    expect(escapeExcelCell('\t=1')).toBe('&#39;\t=1');
    expect(escapeExcelCell(`<img src='x' onerror="alert(1)">&`)).toBe(
      '&lt;img src=&#39;x&#39; onerror=&quot;alert(1)&quot;&gt;&amp;',
    );

    const en = JSON.parse(read('locales/superadmin_branches_overview_en.json')).SUPERADMIN_BRANCHES.OVERVIEW;
    const hi = JSON.parse(read('locales/superadmin_branches_overview_hi.json')).SUPERADMIN_BRANCHES.OVERVIEW;
    expect(Object.keys(en).sort()).toEqual(Object.keys(hi).sort());
  });
});
