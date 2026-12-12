// RESPONSIBILITY: Define source-level test coverage for subscriptions active subscribers using declared fixtures/contracts; it does not claim host runtime execution.
// FLOW: Test runner -> superadmin_subscriptions/subscriptions_active_subscribers/tests/SuperadminSubscriptionsActiveSubscribersDisplayValue.test.ts -> module-local test harness/fixtures -> assertions and regression evidence.
import { describe, expect, it } from 'vitest';
import { displayValue } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersDisplayValue';

describe('SuperadminSubscriptionsActiveSubscribersDisplayValue contract', () => {
  it('uses an en dash for null, undefined, and empty string', () => {
    expect(displayValue(null)).toBe('—');
    expect(displayValue(undefined)).toBe('—');
    expect(displayValue('')).toBe('—');
  });

  it('preserves meaningful values instead of treating them as empty', () => {
    expect(displayValue('Ready')).toBe('Ready');
    expect(displayValue(0)).toBe(0);
    expect(displayValue(false)).toBe(false);
  });
});
