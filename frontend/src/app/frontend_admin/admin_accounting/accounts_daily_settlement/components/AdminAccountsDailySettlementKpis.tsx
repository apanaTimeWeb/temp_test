// RESPONSIBILITY: Interactive KPI summary cards backed by live /kpis API summary with client fallback for fixture tests (Rule 70, Rule 82A).
'use client';

import type {
  DailySettlementKpiSummary,
  DailySettlementRecord,
  SettlementStatus,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { formatPaiseToRupees } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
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

  const summary = useMemo(() => {
    if (kpis) {
      return {
        expectedCash: kpis.expectedCashToday,
        clearedCash: kpis.clearedCashToday,
        pendingCash: kpis.pendingHandoverAmount,
        discrepancyCash: kpis.discrepancyShortageAmount,
        pendingCount: kpis.totalPendingCount,
        flaggedCount: kpis.totalFlaggedCount,
      };
    }

    let expected = 0;
    let cleared = 0;
    let pending = 0;
    let discrepancy = 0;
    let pCount = 0;
    let fCount = 0;

    for (const r of records) {
      expected += r.expectedClosingCash;
      if (r.status === 'APPROVED') {
        cleared += r.actualHandoverCash;
      } else if (r.status === 'PENDING_APPROVAL') {
        // Match backend KPI contract: pending handover sums expected closing cash
        pending += r.expectedClosingCash;
        pCount++;
      } else if (r.status === 'DISCREPANCY_FLAGGED') {
        fCount++;
        if (r.difference < 0) discrepancy += Math.abs(r.difference);
      }
    }

    return {
      expectedCash: expected,
      clearedCash: cleared,
      pendingCash: pending,
      discrepancyCash: discrepancy,
      pendingCount: pCount,
      flaggedCount: fCount,
    };
  }, [kpis, records]);

  const cardBtnCls = (target: 'ALL' | SettlementStatus) =>
    `block w-full rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all ${
      onSelectTab ? 'cursor-pointer' : 'cursor-default'
    } ${activeTab === target && onSelectTab ? 'ring-2 ring-primary' : ''}`;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <button
        type="button"
        onClick={() => onSelectTab?.('ALL')}
        aria-pressed={activeTab === 'ALL'}
        className={cardBtnCls('ALL')}
      >
        <AdminPrimitiveKpiCard
          title={t('EXPECTED_CASH')}
          value={formatPaiseToRupees(summary.expectedCash, locale)}
          subtitle={t('SUB_EXPECTED')}
          icon={<Wallet className="h-5 w-5 text-primary-text" aria-hidden="true" />}
          className="admin-kpi-surface--primary"
        />
      </button>
      <button
        type="button"
        onClick={() => onSelectTab?.('APPROVED')}
        aria-pressed={activeTab === 'APPROVED'}
        className={cardBtnCls('APPROVED')}
      >
        <AdminPrimitiveKpiCard
          title={t('CLEARED_CASH')}
          value={formatPaiseToRupees(summary.clearedCash, locale)}
          subtitle={t('SUB_CLEARED')}
          icon={<CheckCircle2 className="h-5 w-5 text-success-text" aria-hidden="true" />}
          className="admin-kpi-surface--success"
        />
      </button>
      <button
        type="button"
        onClick={() => onSelectTab?.('PENDING_APPROVAL')}
        aria-pressed={activeTab === 'PENDING_APPROVAL'}
        className={cardBtnCls('PENDING_APPROVAL')}
      >
        <AdminPrimitiveKpiCard
          title={t('PENDING_HANDOVER')}
          value={formatPaiseToRupees(summary.pendingCash, locale)}
          subtitle={t('SHIFTS_PENDING_SUB', { count: summary.pendingCount })}
          icon={<Clock className="h-5 w-5 text-warning-text" aria-hidden="true" />}
          className="admin-kpi-surface--warning"
        />
      </button>
      <button
        type="button"
        onClick={() => onSelectTab?.('DISCREPANCY_FLAGGED')}
        aria-pressed={activeTab === 'DISCREPANCY_FLAGGED'}
        className={cardBtnCls('DISCREPANCY_FLAGGED')}
      >
        <AdminPrimitiveKpiCard
          title={t('DISCREPANCY_SHORTAGE')}
          value={formatPaiseToRupees(summary.discrepancyCash, locale)}
          subtitle={t('SHIFTS_FLAGGED_SUB', { count: summary.flaggedCount })}
          icon={<AlertTriangle className="h-5 w-5 text-danger-text" aria-hidden="true" />}
          className="admin-kpi-surface--danger"
        />
      </button>
    </div>
  );
}

export default AdminAccountsDailySettlementKpis;
