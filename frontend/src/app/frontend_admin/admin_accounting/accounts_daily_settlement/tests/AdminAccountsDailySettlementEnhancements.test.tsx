import {
  adminAccountsDailySettlementKeys,
  buildDailySettlementScopeKey,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.query_keys';
import * as urlConfig from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/config/admin_accounts_daily_settlement.url_config';
import en from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/locales/admin_accounts_daily_settlement_en.json';
import hi from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/locales/admin_accounts_daily_settlement_hi.json';
import { escapeSettlementExcelCell } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementCsvExcel';
import { resolveAdminAccountsDailySettlementErrorMessage } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/resolveAdminAccountsDailySettlementErrorMessage';
import {
  fetchDailySettlementKpis,
  fetchDailySettlements,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/api/admin_accounts_daily_settlement.api';
import {
  formatSettlementDate,
  isSafeSettlementHttpUrl,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { AdminAccountsDailySettlementMobileCard } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementMobileCard';
import { MANAGER_ACCOUNTING_EXPENSE_CATEGORIES } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import { ApiResponseError } from '@/lib/apiSchema';
import { describe, expect, it, vi } from 'vitest';

const { apiFetchSpy } = vi.hoisted(() => ({ apiFetchSpy: vi.fn() }));
vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>();
  return { ...actual, apiFetch: apiFetchSpy };
});

describe('accounts_daily_settlement enhancements & security regressions', () => {
  it('strictly exports only ROUTES and API from url_config', () => {
    expect(Object.keys(urlConfig).sort()).toEqual([
      'ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API',
      'ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES',
    ]);
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.root).toBe('/admin/admin_accounting/accounts_daily_settlement');
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.list).toBe('/api/v1/admin/accounts/daily-settlements');
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.approve('s/1')).toBe(
      '/api/v1/admin/accounts/daily-settlements/s%2F1/approve',
    );
    expect(urlConfig.ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.flagDiscrepancy('s/1')).toBe(
      '/api/v1/admin/accounts/daily-settlements/s%2F1/flag-discrepancy',
    );
  });

  it('escapes all 5 HTML entities and neutralizes Excel formula injection while keeping signed decimals', () => {
    expect(escapeSettlementExcelCell('=SUM(A1:A2)')).toBe('&#39;=SUM(A1:A2)');
    expect(escapeSettlementExcelCell('+cmd|"/C calc"')).toBe('&#39;+cmd|&quot;/C calc&quot;');
    expect(escapeSettlementExcelCell('<script>"\'&')).toBe('&lt;script&gt;&quot;&#39;&amp;');
    expect(escapeSettlementExcelCell('-125.50')).toBe('-125.50');
    expect(escapeSettlementExcelCell(-500)).toBe('-500');
  });

  it('masks raw internal, SQL, Prisma, and stack error messages safely', () => {
    const msgs = { network: 'NET_ERR', timeout: 'TIME_ERR', generic: 'GEN_ERR' };
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('PrismaClientKnownRequestError: SELECT * FROM settlements', { statusCode: 500 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('timeout', { statusCode: 408, errorCode: 'TIMEOUT' }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' }),
        msgs,
      ),
    ).toBe('NET_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('Settlement already verified.', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('Settlement already verified.');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('upstream timeout', { statusCode: 504 }),
        msgs,
      ),
    ).toBe('TIME_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('ADMIN_SETTLEMENT_CONFLICT', { statusCode: 409 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(
      resolveAdminAccountsDailySettlementErrorMessage(
        new ApiResponseError('TypeORM queryfailed constraint violation', { statusCode: 400 }),
        msgs,
      ),
    ).toBe('GEN_ERR');
    expect(resolveAdminAccountsDailySettlementErrorMessage(new Error('Failed to fetch'), msgs)).toBe('NET_ERR');
  });

  it('isolates query keys and scope keys across tenant, branch, user, and role', () => {
    const k1 = buildDailySettlementScopeKey({ tenantId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    const k2 = buildDailySettlementScopeKey({ tenantId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'LIBRARY_OWNER' });
    const k3 = buildDailySettlementScopeKey({ tenantId: 'lib-2', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' });
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
    expect(
      adminAccountsDailySettlementKeys.list({ tenantId: 'lib-1', branchId: 'b-1', userId: 'u-1', role: 'ADMIN' }),
    ).not.toEqual(
      adminAccountsDailySettlementKeys.list({ tenantId: 'lib-1', branchId: 'b-2', userId: 'u-1', role: 'ADMIN' }),
    );
  });

  it('keeps EN and HI locale parity for new settlement error and validation keys', () => {
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_NETWORK).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_NETWORK).toBeTruthy();
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_TIMEOUT).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.ERROR_TIMEOUT).toBeTruthy();
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_APPROVE.VALIDATION_AMOUNT_REQUIRED).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_APPROVE.VALIDATION_AMOUNT_REQUIRED).toBeTruthy();
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_FLAG.VALIDATION_NOTES_MIN).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_FLAG.VALIDATION_NOTES_MIN).toBeTruthy();
  });

  it('passes branchId to fetchDailySettlementKpis and guards unsafe slip URLs', async () => {
    apiFetchSpy.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-kpi-1',
      data: {
        expectedCashMinor: '55000',
        clearedCashMinor: '30000',
        pendingHandoverMinor: '25000',
        discrepancyShortageMinor: '500',
        totalPendingCount: 1,
        totalFlaggedCount: 1,
      },
    });
    const kpi = await fetchDailySettlementKpis('branch-42');
    expect(apiFetchSpy).toHaveBeenCalledWith('/api/v1/admin/accounts/daily-settlements/kpis?branchId=branch-42');
    expect(kpi.expectedCashToday).toBe(55000);
    expect(kpi.discrepancyShortageAmount).toBe(500);
    expect(isSafeSettlementHttpUrl('https://cdn.example.com/slip.png')).toBe(true);
    expect(isSafeSettlementHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeSettlementHttpUrl('data:text/html,<svg>')).toBe(false);
    expect(formatSettlementDate('2026-11-01', 'en-IN')).toContain('01');
  });

  it('throws explicit ApiResponseError instead of silent BIGINT truncation or Zod crash', async () => {
    apiFetchSpy.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-overflow-1',
      data: [
        {
          id: 's-big',
          date: '2026-11-01',
          branchId: 'b-1',
          branchName: 'Main',
          shiftName: 'Morning',
          managerId: 'm-1',
          managerName: 'Asha',
          openingCashMinor: '0',
          cashCollectedMinor: '9007199254740993',
          upiCollectedMinor: '0',
          expensesPaidMinor: '0',
          expectedClosingCashMinor: '9007199254740993',
          actualHandoverCashMinor: '0',
          differenceMinor: '0',
          status: 'PENDING_APPROVAL',
          createdAt: '2026-11-01T10:00:00Z',
        },
      ],
    });
    await expect(fetchDailySettlements()).rejects.toMatchObject({
      name: 'ApiResponseError',
      errorCode: 'SETTLEMENT_INTEGER_OVERFLOW',
    });
  });

  it('renders mobile card audit fields (discrepancy reason, approvedBy) with dynamic locale formatting', () => {
    const flaggedRecord = {
      id: 's-flag',
      date: '2026-11-01',
      branchId: 'b-1',
      branchName: 'North Campus',
      shiftName: 'Evening Shift',
      managerId: 'm-1',
      managerName: 'Priya Singh',
      openingCash: 100000,
      cashCollected: 500000,
      upiCollected: 200000,
      expensesPaid: 50000,
      expectedClosingCash: 550000,
      actualHandoverCash: 500000,
      difference: -50000,
      status: 'DISCREPANCY_FLAGGED' as const,
      discrepancyReason: 'CASH_SHORTAGE',
      resolutionAction: 'DEDUCT_SALARY' as const,
      adminNotes: 'Verified against CCTV',
      createdAt: '2026-11-01T18:00:00Z',
    };

    const { rerender } = render(
      <NextIntlClientProvider locale="en-IN" messages={en}>
        <AdminAccountsDailySettlementMobileCard record={flaggedRecord} onApprove={vi.fn()} onFlag={vi.fn()} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('North Campus')).toBeInTheDocument();
    expect(screen.getByText(/Evening Shift/)).toBeInTheDocument();
    expect(screen.getByText(/Physical Cash Shortage/)).toBeInTheDocument();
    expect(screen.getByText('Deduct: Salary')).toBeInTheDocument();
    expect(screen.getByText('Verified against CCTV')).toBeInTheDocument();
    expect(screen.getByText('₹5,500.00')).toBeInTheDocument();

    rerender(
      <NextIntlClientProvider locale="hi-IN" messages={hi}>
        <AdminAccountsDailySettlementMobileCard
          record={{ ...flaggedRecord, status: 'APPROVED', discrepancyReason: null, resolutionAction: null, approvedBy: 'Admin Satyam' }}
          onApprove={vi.fn()}
          onFlag={vi.fn()}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('Admin Satyam')).toBeInTheDocument();
    expect(screen.getByText(/नवंबर|नव॰|01/)).toBeInTheDocument();
  });

  it('AD-U24-B09 & B14: preserves currency, Intl minor-unit exponent, KPI filters, businessDate, byCurrency, and surplus', async () => {
    const {
      adminAccountsDailySettlementFormatCurrency,
      formatMinorUnitsPlain,
      parseMajorUnitsToMinor,
    } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters'
    );
    expect(adminAccountsDailySettlementFormatCurrency(5000, 'en-US', 'JPY')).toContain('5,000');
    expect(adminAccountsDailySettlementFormatCurrency(5000, 'en-US', 'JPY')).not.toContain('.00');
    expect(formatMinorUnitsPlain(12500, 'KWD')).toBe('12.500');
    expect(formatMinorUnitsPlain(5000, 'JPY')).toBe('5000');
    expect(parseMajorUnitsToMinor('12.345', 'KWD')).toBe(12345);
    expect(parseMajorUnitsToMinor('5000', 'JPY')).toBe(5000);
    expect(parseMajorUnitsToMinor('50.5', 'JPY')).toBeNull();

    apiFetchSpy.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-kpi-b14',
      data: {
        currency: 'USD',
        businessDate: '2026-12-20',
        timezone: 'America/New_York',
        dateScope: { mode: 'range', startDate: '2026-12-01', endDate: '2026-12-20' },
        expectedCashMinor: '10000',
        clearedCashMinor: '7000',
        pendingHandoverMinor: '3000',
        discrepancyShortageMinor: '500',
        discrepancySurplusMinor: '250',
        totalPendingCount: 1,
        totalFlaggedCount: 2,
        byCurrency: [
          {
            currency: 'USD',
            totalSettlements: 2,
            pendingApprovalCount: 1,
            approvedCount: 1,
            discrepancyCount: 0,
            expectedCashMinor: '10000',
            clearedCashMinor: '7000',
            pendingHandoverMinor: '3000',
            discrepancyShortageMinor: '0',
            discrepancySurplusMinor: '0',
          },
          {
            currency: 'JPY',
            totalSettlements: 1,
            pendingApprovalCount: 0,
            approvedCount: 0,
            discrepancyCount: 1,
            expectedCashMinor: '5000',
            clearedCashMinor: '0',
            pendingHandoverMinor: '0',
            discrepancyShortageMinor: '500',
            discrepancySurplusMinor: '250',
          },
        ],
      },
    });
    const kpi = await fetchDailySettlementKpis({
      branchId: 'br-9',
      startDate: '2026-12-01',
      endDate: '2026-12-20',
      search: 'alice',
    });
    expect(apiFetchSpy).toHaveBeenLastCalledWith(
      '/api/v1/admin/accounts/daily-settlements/kpis?branchId=br-9&startDate=2026-12-01&endDate=2026-12-20&search=alice',
    );
    expect(kpi.currency).toBe('USD');
    expect(kpi.businessDate).toBe('2026-12-20');
    expect(kpi.discrepancySurplusAmount).toBe(250);
    expect(kpi.byCurrency).toHaveLength(2);
    expect(kpi.byCurrency?.[1]?.currency).toBe('JPY');

    const { AdminAccountsDailySettlementKpis } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementKpis'
    );
    render(
      <NextIntlClientProvider locale="en-US" messages={en}>
        <AdminAccountsDailySettlementKpis records={[]} kpis={kpi} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByTestId('admin_accounts_daily_settlement-by-currency')).toHaveTextContent('JPY');
    expect(screen.getAllByText(/\$100\.00/).length).toBeGreaterThanOrEqual(2);
  });

  it('renders DATE_SCOPE_ALL subtitle for all-dates KPI mode and keeps EN/HI parity for new keys', async () => {
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.KPI_LOAD_ERROR).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.KPI_LOAD_ERROR).toBeTruthy();
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.KPIS.DATE_SCOPE_ALL).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.KPIS.DATE_SCOPE_ALL).toBeTruthy();
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_APPROVE.SLIP_LABEL).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_APPROVE.SLIP_LABEL).toBeTruthy();

    const { AdminAccountsDailySettlementKpis } = await import(
      '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementKpis'
    );
    render(
      <NextIntlClientProvider locale="en-IN" messages={en}>
        <AdminAccountsDailySettlementKpis
          records={[]}
          kpis={{
            expectedCashToday: 0,
            clearedCashToday: 0,
            pendingHandoverAmount: 0,
            discrepancyShortageAmount: 0,
            totalPendingCount: 0,
            totalFlaggedCount: 0,
            currency: 'INR',
            dateScope: { mode: 'all', startDate: null, endDate: null },
          }}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('Across all recorded shifts')).toBeInTheDocument();
    expect(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.RECORD_BTN).toBeTruthy();
    expect(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.RECORD_BTN).toBeTruthy();
    expect(Object.keys(en.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_CREATE).sort()).toEqual(
      Object.keys(hi.ADMIN_ACCOUNTS_DAILY_SETTLEMENT.MODAL_CREATE).sort(),
    );
    expect(MANAGER_ACCOUNTING_EXPENSE_CATEGORIES).toContain('Utilities');
  });
});
