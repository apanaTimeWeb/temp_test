import {
  ADMIN_PLANS_QUERY_KEYS,
  buildPlansScopeKey,
} from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans.query_keys';
import { AdminMembersPlansKpiGrid } from '@/app/frontend_admin/admin_members/members_plans/components/AdminMembersPlansKpiGrid';
import * as urlConfig from '@/app/frontend_admin/admin_members/members_plans/config/admin_members_plans.url_config';
import enMessages from '@/app/frontend_admin/admin_members/members_plans/locales/admin_members_plans_en.json';
import hiMessages from '@/app/frontend_admin/admin_members/members_plans/locales/admin_members_plans_hi.json';
import { escapePlanHtml } from '@/app/frontend_admin/admin_members/members_plans/utils/adminMembersPlansSpreadsheet';
import { resolveAdminMembersPlansErrorMessage } from '@/app/frontend_admin/admin_members/members_plans/utils/resolveAdminMembersPlansErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';

const tEn = (key: string) => {
  const value = (enMessages.ADMIN_PLANS as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : key;
};

describe('Unit 6 — members_plans enhancements & regressions', () => {
  it('exports strictly _ROUTES and _API from url_config (Rule 11)', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_MEMBERS_PLANS_API',
      'ADMIN_MEMBERS_PLANS_ROUTES',
    ]);
  });

  it('escapes all 5 HTML entities in escapePlanHtml', () => {
    expect(escapePlanHtml(`& < > " '`)).toBe('&amp; &lt; &gt; &quot; &#39;');
  });

  it('masks raw network, timeout, 5xx, and internal backend error codes', () => {
    expect(resolveAdminMembersPlansErrorMessage(new Error('Failed to fetch'), tEn)).toBe(
      enMessages.ADMIN_PLANS.ERRORS_NETWORK,
    );
    const abortErr = new Error('timed out');
    abortErr.name = 'AbortError';
    expect(resolveAdminMembersPlansErrorMessage(abortErr, tEn)).toBe(
      enMessages.ADMIN_PLANS.ERRORS_TIMEOUT,
    );
    expect(
      resolveAdminMembersPlansErrorMessage(
        new ApiResponseError('DB_PLAN_CRASH: stack', { statusCode: 500 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_PLANS.LOAD_FAILED);
    expect(
      resolveAdminMembersPlansErrorMessage(
        new ApiResponseError('PLAN_SCOPE_DENIED', { statusCode: 403 }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_PLANS.LOAD_FAILED);
    expect(
      resolveAdminMembersPlansErrorMessage(
        new ApiResponseError('Plan name already exists.', { statusCode: 409 }),
        tEn,
      ),
    ).toBe('Plan name already exists.');
    expect(
      resolveAdminMembersPlansErrorMessage(
        new ApiResponseError('relation "admin_membership_plans" does not exist', { statusCode: 400 }),
        tEn,
        'PERSISTENCE_BLOCKED',
      ),
    ).toBe(enMessages.ADMIN_PLANS.PERSISTENCE_BLOCKED);
    expect(
      resolveAdminMembersPlansErrorMessage(
        new ApiResponseError('Request aborted', { statusCode: 400, errorCode: 'REQUEST_TIMEOUT' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_PLANS.ERRORS_TIMEOUT);
    expect(
      resolveAdminMembersPlansErrorMessage(
        new ApiResponseError('Connection reset', { statusCode: 400, errorCode: 'NETWORK_ERROR' }),
        tEn,
      ),
    ).toBe(enMessages.ADMIN_PLANS.ERRORS_NETWORK);
  });

  it('isolates query keys by userId and role while preserving backward-compatible base shape', () => {
    expect(ADMIN_PLANS_QUERY_KEYS.list({ branchId: 'br-1' })).toEqual([
      'admin_plans',
      'list',
      { libraryId: null, branchId: 'br-1' },
      {},
    ]);
    expect(
      buildPlansScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).not.toBe(
      buildPlansScopeKey({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u2', role: 'library_owner' }),
    );
    expect(
      ADMIN_PLANS_QUERY_KEYS.pricingRules({ libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' }),
    ).toEqual([
      'admin_plans',
      'pricing-rules',
      { libraryId: 'lib-1', branchId: 'br-1', userId: 'u1', role: 'admin' },
    ]);
  });

  it('keeps EN and HI ADMIN_PLANS locale key sets in 1:1 parity', () => {
    expect(Object.keys(hiMessages.ADMIN_PLANS).sort()).toEqual(
      Object.keys(enMessages.ADMIN_PLANS).sort(),
    );
  });

  it('prefers server KPI counts in AdminMembersPlansKpiGrid and falls back when null (AD-U14-B11)', () => {
    const samplePlans = [
      { id: 'p1', name: 'Monthly', price: 1000, currencyCode: 'INR', amountUnit: 'major' as const, duration: '1 Month', durationDays: 30, features: [], status: 'Active' as const, subscribers: 5 },
    ];
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminMembersPlansKpiGrid plans={samplePlans} kpis={{ totalPlans: 12, activePlans: 9, inactivePlans: 3, totalSubscribers: 245 }} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('9')).toBeTruthy();
    expect(screen.getByText('245')).toBeTruthy();
    expect(screen.getByText('3 Inactive')).toBeTruthy();

    rerender(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminMembersPlansKpiGrid plans={samplePlans} kpis={null} />
      </NextIntlClientProvider>,
    );
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('5')).toBeTruthy();
  });
});
