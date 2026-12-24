import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_SUPPORT_TICKETS_API } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';
import { SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/api/superadmin_support_tickets.query_keys';

const LEAF_DIR = resolve(__dirname, '..');

describe('support_tickets audit regressions', () => {
  it('encodes ticket IDs and scopes TanStack Query keys by session', () => {
    expect(SUPERADMIN_SUPPORT_TICKETS_API.TRANSITION('TKT/1?a=b')).toContain('TKT%2F1%3Fa%3Db');
    const scope = { tenantId: 't1', branchId: 'b1', userId: 'u1' };
    expect(SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedList(scope, { page: 1 })).toContain('t1');
    expect(SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS.scopedDetail(scope, 'TKT-1')).toContain('u1');
  });

  it('enforces leaf isolation, z-30 overlays, 300ms debounce, and clean borders', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const pageClientSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsOverviewPageClient.tsx'), 'utf8');
    const modalSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsCreateModal.tsx'), 'utf8');
    const tableSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminSupportTicketsOverviewSemanticTable.tsx'), 'utf8');
    const hookSource = readFileSync(resolve(LEAF_DIR, 'hooks/useSuperadminSupportTicketsOverview.ts'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    const pageSource = readFileSync(resolve(LEAF_DIR, 'page.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(pageClientSource).not.toContain('SuperadminTablePagination');
    expect(modalSource).not.toContain('z-50');
    expect(tableSource).not.toContain('border-border/');
    expect(hookSource).toContain('rawSearch.trim()), 300)');
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
    expect(notFoundSource).toContain('min-h-11');
    expect(pageSource).not.toMatch(/(?<!text-)text-secondary\b/);
    expect(readFileSync(resolve(LEAF_DIR, 'api/superadmin_support_tickets_overview.api.ts'), 'utf8')).not.toContain('obj.message');
    expect(hookSource).not.toContain('ticketsQuery.error.message');
    expect(pageClientSource).toContain("t('COPY.SUPPORT_TICKETS_LOAD_ERROR')");
    expect(readFileSync(resolve(LEAF_DIR, 'utils/SuperadminSupportTicketsOverviewExportUtils.ts'), 'utf8')).toContain('&#39;');
    expect(readFileSync(resolve(LEAF_DIR, 'utils/SuperadminSupportTicketsOverviewExportUtils.ts'), 'utf8')).toContain('<th scope="col">Ticket ID</th>');
    expect(readFileSync(resolve(LEAF_DIR, 'utils/SuperadminSupportTicketsOverviewPrintUtils.ts'), 'utf8')).toContain('&#39;');
    expect(readFileSync(resolve(LEAF_DIR, 'utils/SuperadminSupportTicketsOverviewPrintUtils.ts'), 'utf8')).toContain('<th scope="col" style="width: 11%;">Ticket ID</th>');
    for (const rel of [
      'components/SuperadminSupportTicketsErrorFallback.tsx',
      'components/SuperadminSupportTicketsOverviewEmptyState.tsx',
      'components/SuperadminSupportTicketsSectionErrorBoundary.tsx',
      'hooks/useSuperadminSupportTicketsOverviewConfirm.ts',
    ]) {
      const src = readFileSync(resolve(LEAF_DIR, rel), 'utf8');
      expect(src, `${rel} bare text-primary/secondary`).not.toMatch(/(?<!text-)\btext-(?:primary|secondary)(?!-)\b/);
      expect(src, `${rel} bare text-danger`).not.toMatch(/\btext-danger(?!-text)\b/);
      expect(src, `${rel} bare ring-primary`).not.toMatch(/\bring-primary\b/);
      expect(src, `${rel} undefined border-danger-border`).not.toContain('border-danger-border');
      expect(src, `${rel} undefined border-warning-border`).not.toContain('border-warning-border');
      expect(src, `${rel} undefined border-success-border`).not.toContain('border-success-border');
      expect(src, `${rel} undefined border-primary-border`).not.toContain('border-primary-border');
      expect(src, `${rel} undefined shadow-card`).not.toContain('shadow-card');
    }
    expect(readFileSync(resolve(LEAF_DIR, 'utils/SuperadminSupportTicketsOverviewUtilities.ts'), 'utf8')).toContain('setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)');
  });
});
