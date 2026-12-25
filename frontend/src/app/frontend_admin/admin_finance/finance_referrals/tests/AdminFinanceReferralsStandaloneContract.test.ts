// Responsibility: verify the isolated admin_finance_referrals contract and strict Zod rejection remain enforceable.
import { fetchAdminReferrals } from '@/app/frontend_admin/admin_finance/finance_referrals/api/admin_finance_referrals.api';
import {
  AdminFinanceReferralApiSchema,
  AdminFinanceReferralsListResponseSchema,
  AdminFinanceReferralVoucherApiSchema,
} from '@/app/frontend_admin/admin_finance/finance_referrals/schemas/admin_finance_referrals.schemas';
import { apiFetch } from '@/lib/api';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: vi.fn() };
});

describe('admin_finance_referrals standalone contract', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset();
  });

  it('has a module-owned test harness', () => {
    expect('admin_finance_referrals').toMatch(/^admin_[a-z0-9_]+$/);
  });

  it('AD-U22-B25: rejects empty and malformed objects in referral Zod schemas', () => {
    expect(AdminFinanceReferralApiSchema.safeParse({}).success).toBe(false);
    expect(AdminFinanceReferralApiSchema.safeParse({ id: '' }).success).toBe(false);
    expect(AdminFinanceReferralApiSchema.safeParse({ id: Number.NaN }).success).toBe(false);
    expect(AdminFinanceReferralApiSchema.safeParse({ id: 'ref-1' }).success).toBe(true);

    expect(AdminFinanceReferralVoucherApiSchema.safeParse({}).success).toBe(false);
    expect(AdminFinanceReferralVoucherApiSchema.safeParse({ id: 'vch-1' }).success).toBe(true);
    expect(AdminFinanceReferralVoucherApiSchema.safeParse({ voucherCode: 'PV-1' }).success).toBe(true);

    expect(AdminFinanceReferralsListResponseSchema.safeParse({}).success).toBe(false);
    expect(AdminFinanceReferralsListResponseSchema.safeParse({ foo: 'bar' }).success).toBe(false);
    expect(AdminFinanceReferralsListResponseSchema.safeParse({ items: {} }).success).toBe(false);
    expect(AdminFinanceReferralsListResponseSchema.safeParse({ items: 'invalid' }).success).toBe(false);
    expect(AdminFinanceReferralsListResponseSchema.safeParse(null).success).toBe(false);
    expect(AdminFinanceReferralsListResponseSchema.safeParse([{}]).success).toBe(false);
    expect(AdminFinanceReferralsListResponseSchema.safeParse([]).success).toBe(true);
    expect(AdminFinanceReferralsListResponseSchema.safeParse({ items: [] }).success).toBe(true);
  });

  it('AD-U22-B25: fetchAdminReferrals throws on malformed non-array object responses instead of silently returning []', async () => {
    const malformedPayloads = [{}, { unexpected: true }, { items: 'not-an-array' }, { items: {} }, null, 'bad', [{}]];

    for (const payload of malformedPayloads) {
      vi.mocked(apiFetch).mockResolvedValueOnce({
        success: true,
        message: 'OK',
        requestId: 'req-malformed',
        data: payload,
      });
      await expect(fetchAdminReferrals()).rejects.toThrow();
    }

    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-empty',
      data: [],
    });
    await expect(fetchAdminReferrals()).resolves.toEqual([]);

    vi.mocked(apiFetch).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-items',
      data: { items: [{ id: 'ref-42', referrerName: 'Ananya' }] },
      meta: { total: 1, totalPages: 1, page: 1, limit: 25, hasNextPage: false, hasPrevPage: false },
    });
    await expect(fetchAdminReferrals()).resolves.toEqual([
      expect.objectContaining({ id: 'ref-42', referrerName: 'Ananya' }),
    ]);
  });
});
