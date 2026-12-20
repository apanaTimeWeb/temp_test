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

  it('strips raw error leaks, enforces semantic tokens, min-h-11 touch targets, and table scope="col"', () => {
    const api = readFileSync(resolve(LEAF_DIR, 'api/superadmin_usage_quota_requests.api.ts'), 'utf8');
    const approve = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageQuotaRequestsApproveModal.tsx'), 'utf8');
    const reject = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageQuotaRequestsRejectModal.tsx'), 'utf8');
    const secBoundary = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageQuotaRequestsSectionBoundary.tsx'), 'utf8');
    const table = readFileSync(resolve(LEAF_DIR, 'components/SuperadminUsageQuotaRequestsTable.tsx'), 'utf8');
    const errBoundary = readFileSync(resolve(LEAF_DIR, 'error.tsx'), 'utf8');
    const notFound = readFileSync(resolve(LEAF_DIR, 'not-found.tsx'), 'utf8');

    expect(api).not.toContain('obj.message');
    expect(approve).not.toContain('err.message');
    expect(approve).toContain('border-success-border');
    expect(approve).toContain('border-danger-border');
    expect(approve).not.toMatch(/\bborder-(?:danger|success|warning|primary)(?!-)\b/);
    expect(reject).not.toContain('err.message');
    expect(secBoundary).toContain('border-danger-border');
    expect(secBoundary).toContain('min-h-11');
    expect((table.match(/<th scope="col"/g) ?? []).length).toBe(7);
    expect(errBoundary).toContain('text-danger-text');
    expect(errBoundary).toContain('border-danger-border');
    expect(errBoundary).toContain('text-text-primary');
    expect(errBoundary).toContain('text-text-secondary');
    expect(errBoundary).toContain('min-h-11');
    expect(notFound).toContain('border-warning-border');
    expect(notFound).toContain('min-h-11');
  });
});
