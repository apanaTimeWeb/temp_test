// RESPONSIBILITY: Unit tests for Bulk WhatsApp eligibility, phone sanitization, currency fidelity, and Half-Yearly cycle preservation.
import { describe, expect, it } from 'vitest';
import {
  buildBulkWhatsAppUrl,
  isOverdueEligibleForReminder,
  resolveSubscriptionCurrency,
  sanitizeBulkWhatsAppPhone,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewBulkWhatsAppUtils';
import {
  normalizeDisplayCycle,
  normalizeSubscriptionRecord,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewNormalizers';
import {
  buildSubscriptionActionPayload,
  buildSubscriptionCreatePayload,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/utils/SuperadminSubscriptionsOverviewPayloads';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';

const makeSub = (overrides: Partial<SuperadminSubscriptionRecord>): SuperadminSubscriptionRecord => ({
  id: '11111111-1111-4111-8111-111111111111',
  tenant: 'Nalanda Library',
  plan: 'Pro Plan',
  cycle: 'Half-Yearly',
  mrr: 1200,
  currency: 'USD',
  status: 'Active',
  email: 'owner@nalanda.example',
  phone: '+91 98765 43210',
  ...overrides,
});

describe('subscriptions_overview merged Bulk WhatsApp & Half-Yearly behavior', () => {
  it('excludes Trial, Cancelled, Expired, Suspended, Active, and Paid from overdue payment reminders', () => {
    for (const status of ['Active', 'Paid', 'Trial', 'Cancelled', 'Expired', 'Suspended'] as const) {
      expect(isOverdueEligibleForReminder(makeSub({ status }))).toBe(false);
    }
    for (const status of ['Past Due', 'Grace Period', 'Overdue'] as const) {
      expect(isOverdueEligibleForReminder(makeSub({ status }))).toBe(true);
    }
  });

  it('sanitizes Indian and international phone numbers and rejects empty or short values', () => {
    expect(sanitizeBulkWhatsAppPhone('9876543210')).toBe('919876543210');
    expect(sanitizeBulkWhatsAppPhone('09876543210')).toBe('919876543210');
    expect(sanitizeBulkWhatsAppPhone('+91 98765-43210')).toBe('919876543210');
    expect(sanitizeBulkWhatsAppPhone('12345')).toBeNull();
    expect(sanitizeBulkWhatsAppPhone(null)).toBeNull();
  });

  it('preserves real subscription currency in WhatsApp links and falls back safely to INR', () => {
    expect(resolveSubscriptionCurrency('usd')).toBe('USD');
    expect(resolveSubscriptionCurrency('')).toBe('INR');
    const url = buildBulkWhatsAppUrl(
      '919876543210',
      'Hello {tenant}, MRR {mrr}',
      makeSub({ currency: 'USD', mrr: 50 }),
      'en-US',
      { partner: 'Partner', plan: 'Plan', status: 'Active' },
    );
    expect(url).toContain('https://wa.me/919876543210?text=');
    expect(decodeURIComponent(url)).toContain('$50');
  });

  it('preserves Half-Yearly cycle across normalizer and create/action payloads', () => {
    expect(normalizeDisplayCycle('HALF_YEARLY')).toBe('Half-Yearly');
    expect(normalizeDisplayCycle('Half-Yearly')).toBe('Half-Yearly');
    const normalized = normalizeSubscriptionRecord({
      id: 'sub-1',
      libraryName: 'Apex Library',
      planName: 'Growth',
      billingCycle: 'HALF_YEARLY',
      displayStatus: 'Grace Period',
      mrr: 599,
      currency: 'usd',
      email: 'a@b.co',
      phone: '+919999999999',
    });
    expect(normalized.cycle).toBe('Half-Yearly');
    expect(normalized.currency).toBe('USD');
    expect(normalized.email).toBe('a@b.co');
    expect(buildSubscriptionCreatePayload(normalized).cycle).toBe('Half-Yearly');
    expect(buildSubscriptionActionPayload(normalized).cycle).toBe('Half-Yearly');
  });
});
