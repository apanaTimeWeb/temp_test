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
    expect(pageSource).not.toMatch(/(?<!text-)text-secondary\b/);
  });
});
