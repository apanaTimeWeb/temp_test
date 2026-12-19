// RESPONSIBILITY: Regression tests covering P0/P1 fixes applied during deep audit of subscriptions_overview.
import { describe, expect, it } from 'vitest';
import * as UrlConfig from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/config/superadmin_subscriptions_overview.url_config';
import {
  SUPERADMIN_NEW_SUBSCRIPTION_SCHEMA,
  SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/superadmin_subscriptions_overview.schema';
import {
  buildSubscriptionActionPayload,
  buildSubscriptionCreatePayload,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewPayloads';
import {
  unwrapSubscriptionArray,
  unwrapSubscriptionObject,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewEnvelope';
import { SUBSCRIPTIONS_SEARCH_DEBOUNCE_MS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewDebounce';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.query_keys';

describe('subscriptions_overview audit regression contracts', () => {
  it('enforces Rule 11 exactly two exports from url_config.ts', () => {
    const exportKeys = Object.keys(UrlConfig).sort();
    expect(exportKeys).toEqual([
      'SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API',
      'SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTES',
    ]);
  });

  it('aligns couponCode max length with backend DTO limit (40 chars)', () => {
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_LIMITS.MAX_COUPON_CODE_LENGTH).toBe(40);
    const valid = SUPERADMIN_NEW_SUBSCRIPTION_SCHEMA.safeParse({
      tenant: 'Apex Library',
      email: 'billing@apexlib.org',
      plan: 'Growth',
      cycle: 'Monthly',
      customPrice: 1999,
      branchesCount: 2,
      isTrial: false,
      couponCode: 'A'.repeat(40),
    });
    expect(valid.success).toBe(true);

    const tooLong = SUPERADMIN_NEW_SUBSCRIPTION_SCHEMA.safeParse({
      tenant: 'Apex Library',
      email: 'billing@apexlib.org',
      plan: 'Growth',
      cycle: 'Monthly',
      customPrice: 1999,
      branchesCount: 2,
      isTrial: false,
      couponCode: 'A'.repeat(41),
    });
    expect(tooLong.success).toBe(false);
  });

  it('unwraps canonical ApiResponse envelopes without cross-module helper imports', () => {
    expect(unwrapSubscriptionArray({ success: true, data: [{ id: '1' }] })).toEqual([{ id: '1' }]);
    expect(unwrapSubscriptionArray({ success: true, data: { items: [{ id: '2' }] } })).toEqual([{ id: '2' }]);
    expect(unwrapSubscriptionArray({ success: false, data: null })).toBeNull();
    expect(unwrapSubscriptionObject({ success: true, data: { total: 5 } })).toEqual({ total: 5 });
    expect(unwrapSubscriptionObject({ success: false, data: { total: 5 } })).toBeNull();
  });

  it('preserves authoritative plan and includes optional audit reason without fake Starter fallback', () => {
    const actionPayload = buildSubscriptionActionPayload(
      {
        id: 'sub-1',
        tenant: 'Tenant A',
        plan: '',
        cycle: 'Yearly',
        mrr: 4999,
        status: 'Suspended',
        gracePeriodDays: 10,
        autoRenewal: false,
        discountPercent: 15,
      },
      'Overdue invoice follow-up',
    );
    expect(actionPayload.plan).toBe('');
    expect(actionPayload.cycle).toBe('Yearly');
    expect(actionPayload.reason).toBe('Overdue invoice follow-up');

    const createPayload = buildSubscriptionCreatePayload({
      id: '',
      tenant: '  Apex Library  ',
      email: '  billing@apexlib.org  ',
      plan: 'Enterprise',
      cycle: 'Monthly',
      customPrice: 5000,
      mrr: 5000,
      status: 'Trial',
      branchesCount: 150,
      couponCode: 'save20',
    });
    expect(createPayload.tenant).toBe('Apex Library');
    expect(createPayload.email).toBe('billing@apexlib.org');
    expect(createPayload.branchesCount).toBe(100);
    expect(createPayload.isTrial).toBe(true);
    expect(createPayload.couponCode).toBe('SAVE20');
  });

  it('enforces >= 300ms search debounce constant', () => {
    expect(SUBSCRIPTIONS_SEARCH_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
  });

  it('scopes query keys by tenant, branch, and user session identity', () => {
    const scope = { tenantId: 't-1', branchId: 'b-2', userId: 'u-9' };
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.scopedList(scope, { page: 1 })).toEqual([
      'superadmin',
      'superadmin_subscriptions',
      'subscriptions_overview',
      't-1',
      'b-2',
      'u-9',
      'list',
      { page: 1 },
    ]);
    expect(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_QUERY_KEYS.scopedDetail(scope, 'sub-42')).toEqual([
      'superadmin',
      'superadmin_subscriptions',
      'subscriptions_overview',
      't-1',
      'b-2',
      'u-9',
      'detail',
      'sub-42',
    ]);
  });
});
