// RESPONSIBILITY: Interactive KPI summary cards backed by live /kpis API summary with client fallback for fixture tests (Rule 70, Rule 82A).
'use client';

import type {
  DailySettlementKpiSummary,
  DailySettlementRecord,
  SettlementStatus,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import {
  formatPaiseToRupees,
  normalizeSettlementCurrency,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import AdminPrimitiveKpiCard from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveKpiCard';
import { AlertTriangle, CheckCircle2, Clock, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

interface AdminAccountsDailySettlementKpisProps {
  records: DailySettlementRecord[];
  kpis?: DailySettlementKpiSummary | null;
  activeTab?: 'ALL' | SettlementStatus;
  onSelectTab?: (tab: 'ALL' | SettlementStatus) => void;
}

export function AdminAccountsDailySettlementKpis({
  records,
  kpis,
  activeTab = 'ALL',
  onSelectTab,
}: AdminAccountsDailySettlementKpisProps) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT.KPIS');
  const locale = useLocale();
  const safeLabel = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;

  const summary = useMemo(() => {
    if (kpis) {
      const currency = normalizeSettlementCurrency(kpis.currency ?? records[0]?.currency);
      return {
        currency,
        expectedCash: kpis.expectedCashToday,
        clearedCash: kpis.clearedCashToday,
        pendingCash: kpis.pendingHandoverAmount,
        discrepancyCash: kpis.discrepancyShortageAmount,
        discrepancySurplus: kpis.discrepancySurplusAmount ?? 0,
        pendingCount: kpis.totalPendingCount,
        flaggedCount: kpis.totalFlaggedCount,
        byCurrency: kpis.byCurrency ?? [],
        dateScope: kpis.dateScope ?? null,
      };
    }

    const currency = normalizeSettlementCurrency(records[0]?.currency);
    let expected = 0;
    let cleared = 0;
    let pending = 0;
    let discrepancy = 0;
    let surplus = 0;
    let pCount = 0;
    let fCount = 0;
    const grouped = new Map<string, { expected: number; cleared: number; pending: number; shortage: number; surplus: number; count: number; pCount: number; aCount: number; fCount: number }>();

    for (const r of records) {
      const cur = normalizeSettlementCurrency(r.currency);
      const bucket = grouped.get(cur) ?? { expected: 0, cleared: 0, pending: 0, shortage: 0, surplus: 0, count: 0, pCount: 0, aCount: 0, fCount: 0 };
      bucket.count++;
      bucket.expected += r.expectedClosingCash;
      if (r.status === 'APPROVED') {
        bucket.cleared += r.actualHandoverCash;
        bucket.aCount++;
      } else if (r.status === 'PENDING_APPROVAL') {
        bucket.pending += r.expectedClosingCash;
        bucket.pCount++;
      } else if (r.status === 'DISCREPANCY_FLAGGED') {
        bucket.fCount++;
        if (r.difference < 0) bucket.shortage += Math.abs(r.difference);
        if (r.difference > 0) bucket.surplus += r.difference;
      }
      grouped.set(cur, bucket);
      if (cur === currency) {
        expected += r.expectedClosingCash;
        if (r.status === 'APPROVED') cleared += r.actualHandoverCash;
        else if (r.status === 'PENDING_APPROVAL') { pending += r.expectedClosingCash; pCount++; }
        else if (r.status === 'DISCREPANCY_FLAGGED') {
          fCount++;
          if (r.difference < 0) discrepancy += Math.abs(r.difference);
          if (r.difference > 0) surplus += r.difference;
        }
      }
    }

    const byCurrency = grouped.size > 1
      ? Array.from(grouped.entries()).map(([cur, b]) => ({
        currency: cur,
        totalSettlements: b.count,
        pendingApprovalCount: b.pCount,
        approvedCount: b.aCount,
        discrepancyCount: b.fCount,
        expectedCashToday: b.expected,
        clearedCashToday: b.cleared,
        pendingHandoverAmount: b.pending,
        discrepancyShortageAmount: b.shortage,
        discrepancySurplusAmount: b.surplus,
      }))
      : [];

    return {
      currency,
      expectedCash: expected,
      clearedCash: cleared,
      pendingCash: pending,
      discrepancyCash: discrepancy,
      discrepancySurplus: surplus,
      pendingCount: pCount,
      flaggedCount: fCount,
      byCurrency,
      dateScope: null,
    };
  }, [kpis, records]);

  const cardBtnCls = (target: 'ALL' | SettlementStatus) =>
    `block w-full rounded-2xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
      onSelectTab ? 'cursor-pointer' : 'cursor-default'
    } ${activeTab === target && onSelectTab ? 'ring-2 ring-primary' : ''}`;

  const surplusText = summary.discrepancySurplus > 0
    ? ` · +${formatPaiseToRupees(summary.discrepancySurplus, locale, summary.currency)} ${safeLabel('SURPLUS_SUB', 'surplus')}`
    : '';
  const expectedSub = summary.dateScope?.mode === 'range'
    ? safeLabel('DATE_SCOPE_RANGE', 'Selected date range totals')
    : summary.dateScope?.mode === 'all'
      ? safeLabel('DATE_SCOPE_ALL', 'Across all recorded shifts')
      : t('SUB_EXPECTED');

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button type="button" onClick={() => onSelectTab?.('ALL')} aria-pressed={activeTab === 'ALL'} className={cardBtnCls('ALL')}>
          <AdminPrimitiveKpiCard
            title={t('EXPECTED_CASH')}
            value={formatPaiseToRupees(summary.expectedCash, locale, summary.currency)}
            subtitle={expectedSub}
            icon={<Wallet className="h-5 w-5 text-primary-text" aria-hidden="true" />}
            className="admin-kpi-surface--primary"
          />
        </button>
        <button type="button" onClick={() => onSelectTab?.('APPROVED')} aria-pressed={activeTab === 'APPROVED'} className={cardBtnCls('APPROVED')}>
          <AdminPrimitiveKpiCard
            title={t('CLEARED_CASH')}
            value={formatPaiseToRupees(summary.clearedCash, locale, summary.currency)}
            subtitle={t('SUB_CLEARED')}
            icon={<CheckCircle2 className="h-5 w-5 text-success-text" aria-hidden="true" />}
            className="admin-kpi-surface--success"
          />
        </button>
        <button type="button" onClick={() => onSelectTab?.('PENDING_APPROVAL')} aria-pressed={activeTab === 'PENDING_APPROVAL'} className={cardBtnCls('PENDING_APPROVAL')}>
          <AdminPrimitiveKpiCard
            title={t('PENDING_HANDOVER')}
            value={formatPaiseToRupees(summary.pendingCash, locale, summary.currency)}
            subtitle={t('SHIFTS_PENDING_SUB', { count: summary.pendingCount })}
            icon={<Clock className="h-5 w-5 text-warning-text" aria-hidden="true" />}
            className="admin-kpi-surface--warning"
          />
        </button>
        <button type="button" onClick={() => onSelectTab?.('DISCREPANCY_FLAGGED')} aria-pressed={activeTab === 'DISCREPANCY_FLAGGED'} className={cardBtnCls('DISCREPANCY_FLAGGED')}>
          <AdminPrimitiveKpiCard
            title={t('DISCREPANCY_SHORTAGE')}
            value={formatPaiseToRupees(summary.discrepancyCash, locale, summary.currency)}
            subtitle={`${t('SHIFTS_FLAGGED_SUB', { count: summary.flaggedCount })}${surplusText}`}
            icon={<AlertTriangle className="h-5 w-5 text-danger-text" aria-hidden="true" />}
            className="admin-kpi-surface--danger"
          />
        </button>
      </div>
      {summary.byCurrency.length > 1 && (
        <div data-testid="admin_accounts_daily_settlement-by-currency" className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface-highlight px-3 py-2 text-xs text-text-secondary">
          <span className="font-semibold text-text-primary">{safeLabel('MULTI_CURRENCY_BREAKDOWN', 'By Currency')}:</span>
          {summary.byCurrency.map((bucket) => (
            <span key={bucket.currency} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-text-primary">
              <strong className="font-sans">{bucket.currency}</strong>
              <span>{formatPaiseToRupees(bucket.expectedCashToday, locale, bucket.currency)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminAccountsDailySettlementKpis;
