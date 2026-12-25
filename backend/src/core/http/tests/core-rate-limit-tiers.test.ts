// RESPONSIBILITY: Unit test verifying CORE_RATE_LIMIT_TIER_MAP registration and safe bucket resolution.
// FLOW: tsx --test -> core-rate-limit-tiers.constants.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CORE_RATE_LIMIT_TIER_MAP,
  isRegisteredCoreRateLimitTier,
  resolveCoreRateLimitTier,
} from '@/core/http/constants/core-rate-limit-tiers.constants.js';
import { ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';
import { ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';

describe('CORE_RATE_LIMIT_TIER_MAP', () => {
  it('registers ADMIN_FINANCE_REPORT_READ and resolves both accounting report constants to read', () => {
    assert.equal(ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER, 'ADMIN_FINANCE_REPORT_READ');
    assert.equal(ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER, 'ADMIN_FINANCE_REPORT_READ');
    assert.equal(isRegisteredCoreRateLimitTier('ADMIN_FINANCE_REPORT_READ'), true);
    assert.equal(CORE_RATE_LIMIT_TIER_MAP.ADMIN_FINANCE_REPORT_READ, 'read');
    assert.equal(resolveCoreRateLimitTier(ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER), 'read');
    assert.equal(resolveCoreRateLimitTier(ADMIN_ACCOUNTING_SEAT_GAP_RATE_TIER), 'read');
  });

  it('maps read/export tiers to read and standard/write/strict tiers to write', () => {
    assert.equal(resolveCoreRateLimitTier('ADMIN_DASHBOARD_READ'), 'read');
    assert.equal(resolveCoreRateLimitTier('MANAGER_ACCOUNTING_EXPORT'), 'read');
    assert.equal(resolveCoreRateLimitTier('ADMIN_STANDARD'), 'write');
    assert.equal(resolveCoreRateLimitTier('ADMIN_STAFF_PAYROLL'), 'write');
    assert.equal(resolveCoreRateLimitTier('ADMIN_COMM_STANDARD'), 'write');
    assert.equal(resolveCoreRateLimitTier('PUBLIC_AUTH_STRICT'), 'write');
  });

  it('fails safely on unknown, non-string, or prototype-chain keys and keeps map frozen', () => {
    assert.equal(Object.isFrozen(CORE_RATE_LIMIT_TIER_MAP), true);
    for (const bad of ['UNREGISTERED_TIER', '', undefined, null, 123, 'toString', '__proto__', 'constructor']) {
      assert.equal(isRegisteredCoreRateLimitTier(bad), false);
      assert.equal(resolveCoreRateLimitTier(bad), 'write');
      assert.equal(resolveCoreRateLimitTier(bad, 'read'), 'read');
    }
  });
});
