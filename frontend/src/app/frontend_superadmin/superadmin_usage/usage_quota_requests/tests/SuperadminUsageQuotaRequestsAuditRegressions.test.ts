import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_API } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/config/superadmin_usage_quota_requests.url_config';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/api/superadmin_usage_quota_requests.query_keys';

const LEAF_DIR = resolve(__dirname, '..');

describe('usage_quota_requests audit regressions', () => {
  it('encodes dynamic request IDs in approve/reject API endpoints', () => {
    expect(SUPERADMIN_USAGE_QUOTA_REQUESTS_API.approve('req/1?x=2')).toContain('req%2F1%3Fx%3D2');
    expect(SUPERADMIN_USAGE_QUOTA_REQUESTS_API.reject('req/2')).toContain('req%2F2');
  });

  it('scopes query keys by tenant, branch, and user', () => {
    const scope = { tenantId: 't1', branchId: 'b1', userId: 'u1' };
    expect(SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.scopedList(scope, { page: 1 })).toContain('t1');
    expect(SUPERADMIN_USAGE_QUOTA_REQUESTS_QUERY_KEYS.scopedKpis(scope)).toContain('u1');
  });

  it('keeps leaf isolation, z-30 overlays, and accessible modal semantics', () => {
    const loadingSource = readFileSync(resolve(LEAF_DIR, 'loading.tsx'), 'utf8');
    const tableSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageQuotaRequestsTable.tsx'), 'utf8');
    const approveSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageQuotaRequestsApproveModal.tsx'), 'utf8');
    const rejectSource = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageQuotaRequestsRejectModal.tsx'), 'utf8');
    const notFoundSource = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');
    expect(loadingSource).not.toContain('SuperadminPageLoader');
    expect(tableSource).not.toContain('SuperadminTablePagination');
    expect(approveSource).not.toContain('z-[150]');
    expect(approveSource).toContain('aria-modal="true"');
    expect(rejectSource).not.toContain('z-[150]');
    expect(rejectSource).toContain('aria-modal="true"');
    expect(notFoundSource).not.toMatch(/(?<!text-)text-secondary\b/);
  });
});
