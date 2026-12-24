// RESPONSIBILITY: Regression tests locking audit fixes for superadmin_system/system_audit_logs.
// FLOW: Vitest -> source & contract assertions -> prevents re-introduction of audited defects.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_AUDIT_LOGS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/api/superadmin_audit_logs.query_keys';

const ROOT = resolve(process.cwd(), 'src/app/frontend_superadmin/superadmin_system/system_audit_logs');

describe('system_audit_logs audit regressions', () => {
  it('removes cross-module loader/pagination imports and enforces 300ms debounce with scoped query keys', () => {
    const loading = readFileSync(resolve(ROOT, 'loading.tsx'), 'utf8');
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsOverviewPageClient.tsx'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSystemAuditLogs.ts'), 'utf8');

    expect(loading).not.toContain('SuperadminLoader');
    expect(loading).toContain('SuperadminAuditLogsListSkeleton');
    expect(pageClient).not.toContain('SuperadminTablePagination');
    expect(pageClient).toContain('SuperadminAuditLogsPagination');
    expect(pageClient).toContain('SuperadminAuditLogsSectionBoundary');
    expect(hook).toContain('rawSearch.trim()), 300)');
    expect(hook).toContain('scopedList(cacheScope, queryFilters)');
    expect(SUPERADMIN_AUDIT_LOGS_QUERY_KEYS.scopedList('tenant-a', { page: 1 })).toEqual([
      'superadmin',
      'superadmin_system',
      'audit_logs',
      'tenant-a',
      'list',
      { page: 1 },
    ]);
  });

  it('uses z-30 overlay, no fabricated device/requestId fallbacks, and semantic text/motion-safe tokens', () => {
    const drawer = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsOverviewDetailDrawer.tsx'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const page = readFileSync(resolve(ROOT, 'page.tsx'), 'utf8');
    const fallback = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsErrorFallback.tsx'), 'utf8');
    const emptyState = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsOverviewEmptyState.tsx'), 'utf8');

    expect(drawer).not.toContain('z-[9999]');
    expect(drawer).toContain('z-30');
    expect(drawer).toContain('bg-overlay');
    expect(drawer).not.toContain('Chrome / macOS Darwin');
    expect(drawer).not.toContain('req_${log.id.toLowerCase()}');
    expect(drawer).not.toMatch(/(?<!motion-safe:)active:scale-95/);
    expect(notFound).not.toMatch(/(?<!text-)text-(?:primary|secondary)\b/);
    expect(page).not.toMatch(/(?<!text-)text-secondary\b/);
    expect(fallback).not.toMatch(/\btext-danger(?!-text)\b/);
    expect(emptyState).not.toMatch(/(?<!text-)text-secondary\b/);
  });

  it('withholds raw server/error messages, localizes refresh toasts, guards CSV tab/CR, and meets min-h-11 touch targets', () => {
    const api = readFileSync(resolve(ROOT, 'api/superadmin_audit_logs_overview.api.ts'), 'utf8');
    const hook = readFileSync(resolve(ROOT, 'hooks/useSuperadminSystemAuditLogs.ts'), 'utf8');
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsOverviewPageClient.tsx'), 'utf8');
    const boundary = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsSectionBoundary.tsx'), 'utf8');
    const notFound = readFileSync(resolve(ROOT, 'not-found.tsx'), 'utf8');
    const csvUtil = readFileSync(resolve(ROOT, 'utils/SuperadminAuditLogsOverviewExportUtilities.ts'), 'utf8');

    expect(api).not.toContain('obj.message');
    expect(hook).not.toContain('logsQuery.error.message');
    expect(hook).not.toContain('result.error.message');
    expect(hook).toContain('AUDIT_LOGS_LOAD_ERROR');
    expect(hook).toContain("t('COPY.AUDIT_LOGS_REFRESH_ERROR')");
    expect(hook).toContain("t('COPY.AUDIT_LOGS_REFRESH_SUCCESS')");
    expect(pageClient).toContain("t('COPY.AUDIT_LOGS_LOAD_ERROR')");
    expect(pageClient).toContain('min-h-11');
    expect(boundary).toContain('min-h-11');
    expect(notFound).toContain('min-h-11');
    expect(csvUtil).toContain('[\\t\\r]');
  });

  it('uses only defined semantic Tailwind tokens, delays CSV objectUrl revoke, and handles clipboard failures', () => {
    const files = [
      'components/SuperadminAuditLogsOverviewColumns.tsx',
      'components/SuperadminAuditLogsOverviewDetailDrawer.tsx',
      'components/SuperadminAuditLogsOverviewHeroHeader.tsx',
      'components/SuperadminAuditLogsOverviewKpiCards.tsx',
      'components/SuperadminAuditLogsOverviewPageClient.tsx',
      'components/SuperadminAuditLogsOverviewSemanticTable.tsx',
      'components/SuperadminAuditLogsOverviewToolbar.tsx',
      'components/SuperadminAuditLogsPagination.tsx',
      'components/SuperadminAuditLogsSectionBoundary.tsx',
    ];
    for (const rel of files) {
      const content = readFileSync(resolve(ROOT, rel), 'utf8');
      expect(content, rel).not.toMatch(/\bshadow-card\b/);
      expect(content, rel).not.toMatch(/\bborder-(?:primary|success|warning|danger|info)-border\b/);
    }
    const pageClient = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsOverviewPageClient.tsx'), 'utf8');
    expect(pageClient).toContain('setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)');
    const drawer = readFileSync(resolve(ROOT, 'components/SuperadminAuditLogsOverviewDetailDrawer.tsx'), 'utf8');
    expect(drawer).toContain('.catch(() =>');
  });
});
