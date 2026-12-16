import { describe, it, expect } from 'vitest';
import {
  ApproveQuotaRequestSchema,
  QuotaRequestsKpisResponseSchema,
  QuotaRequestsListEnvelopeSchema,
  RejectQuotaRequestSchema,
} from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/schemas/SuperadminUsageQuotaRequestsSchemas';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_API } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/config/superadmin_usage_quota_requests.url_config';

describe('SuperadminUsageQuotaRequestsSchemas', () => {
  it('validates approve request form values successfully', () => {
    const valid = ApproveQuotaRequestSchema.safeParse({
      requestId: 'req-nalanda-branch-4',
      approvedLimit: 4,
      addonFeeMonthlyInr: 1500,
      reviewNotes: 'Authorized 4th branch expansion',
    });
    expect(valid.success).toBe(true);
  });

  it('rejects approval when limit is non-positive', () => {
    const invalid = ApproveQuotaRequestSchema.safeParse({
      requestId: 'req-1',
      approvedLimit: 0,
      addonFeeMonthlyInr: 0,
    });
    expect(invalid.success).toBe(false);
  });

  it('validates reject request form values and requires explanation', () => {
    const valid = RejectQuotaRequestSchema.safeParse({
      requestId: 'req-gyansagar-sms-10k',
      rejectionReason: 'Please switch to WhatsApp business notifications.',
    });
    expect(valid.success).toBe(true);

    const invalid = RejectQuotaRequestSchema.safeParse({
      requestId: 'req-gyansagar-sms-10k',
      rejectionReason: 'No', // Too short (< 5 chars)
    });
    expect(invalid.success).toBe(false);
  });

  it('validates 1:1 API routes, KPI response, and paginated list envelope schemas', () => {
    expect(SUPERADMIN_USAGE_QUOTA_REQUESTS_API.list).toBe('/api/v1/superadmin/usage/quota-requests');
    expect(SUPERADMIN_USAGE_QUOTA_REQUESTS_API.kpis).toBe('/api/v1/superadmin/usage/quota-requests/kpis');
    expect(SUPERADMIN_USAGE_QUOTA_REQUESTS_API.approve('qr-1')).toBe('/api/v1/superadmin/usage/quota-requests/qr-1/approve');

    const kpis = QuotaRequestsKpisResponseSchema.parse({
      totalRequests: 3,
      pendingReviewCount: 2,
      approvedCount: 1,
      rejectedCount: 0,
      branchExpansionRequestsCount: 1,
    });
    expect(kpis.pendingReviewCount).toBe(2);

    const list = QuotaRequestsListEnvelopeSchema.parse({
      items: [],
      total: 0,
      page: 1,
      limit: 10,
    });
    expect(list.total).toBe(0);
  });
});
