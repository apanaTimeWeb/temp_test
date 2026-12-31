'use client';

import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { formatDepositInr } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsHelpers';
import { AlertCircle, ArrowDownLeft, IndianRupee, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerFinanceSecurityDepositsKpisProps {
  deposits: ManagerFinanceSecurityDepositsSampleDeposit[];
  timeHorizonLabel: string;
  hasError?: boolean;
}

export function ManagerFinanceSecurityDepositsKpis({
  deposits,
  timeHorizonLabel,
  hasError = false,
}: ManagerFinanceSecurityDepositsKpisProps) {
  const tUi = useTranslations('manager.manager_security_deposits.ui');
  const fmtByCurrency = (map: Map<string, number>): string =>
    map.size === 0
      ? formatDepositInr(0)
      : Array.from(map.entries()).map(([ccy, val]) =>
          ccy === 'INR'
            ? formatDepositInr(val)
            : new Intl.NumberFormat('en-US', { style: 'currency', currency: ccy, maximumFractionDigits: 2 }).format(val / 100),
        ).join(' · ');
  const escrowByCurr = new Map<string, number>();
  const deductionsByCurr = new Map<string, number>();
  for (const d of deposits) {
    const ccy = String((d as ManagerFinanceSecurityDepositsSampleDeposit & { currency?: string }).currency ?? 'INR').toUpperCase();
    if (d.status === 'held') {
      escrowByCurr.set(ccy, (escrowByCurr.get(ccy) ?? 0) + Math.max(0, d.depositAmount - (d.deductionAmount || 0)));
    }
    if ((d.deductionAmount || 0) > 0) {
      deductionsByCurr.set(ccy, (deductionsByCurr.get(ccy) ?? 0) + (d.deductionAmount || 0));
    }
  }
  const forfeitedCount = deposits.filter((d) => d.status === 'forfeited').length;
  const refundedCount = deposits.filter((d) => d.status === 'refunded').length;
  const isScopedHorizon = Boolean(timeHorizonLabel && timeHorizonLabel !== 'All Time' && timeHorizonLabel !== 'All Deposits');

  const cards = [
    {
      key: 'escrow',
      variant: 'cyan',
      label: tUi('deposits_held'),
      labelCls: 'text-info-text',
      val: hasError ? '—' : fmtByCurrency(escrowByCurr),
      valCls: 'text-info-text',
      chip: isScopedHorizon ? timeHorizonLabel : tUi('held'),
      sub: tUi('review_student_security_deposit_records'),
      subCls: 'text-text-secondary',
      Icon: ShieldCheck,
    },
    {
      key: 'forfeited',
      variant: 'amber',
      label: tUi('forfeited'),
      labelCls: 'text-text-secondary',
      val: hasError ? '—' : String(forfeitedCount),
      valCls: 'text-warning-text',
      chip: tUi('forfeited'),
      sub: tUi('security_deposits'),
      subCls: 'text-text-secondary',
      Icon: AlertCircle,
    },
    {
      key: 'deductions',
      variant: 'rose',
      label: tUi('deduction_inr'),
      labelCls: 'text-text-secondary',
      val: hasError ? '—' : fmtByCurrency(deductionsByCurr),
      valCls: 'text-danger-text',
      chip: tUi('deduction'),
      sub: tUi('deduction_reason'),
      subCls: 'text-text-secondary',
      Icon: IndianRupee,
    },
    {
      key: 'refunded',
      variant: 'emerald',
      label: tUi('refunded'),
      labelCls: 'text-text-secondary',
      val: hasError ? '—' : String(refundedCount),
      valCls: 'text-success-text',
      chip: tUi('refunded'),
      sub: tUi('refunds'),
      subCls: 'text-text-secondary',
      Icon: ArrowDownLeft,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(({ key, variant, label, labelCls, val, valCls, chip, sub, subCls, Icon }) => (
        <div
          key={key}
          className={`fin-deposit-kpi-card--${variant} group relative overflow-hidden rounded-2xl border p-5 motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between`}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className={`text-xs font-semibold uppercase tracking-wider ${labelCls}`}>{label}</span>
              <div className="fin-deposit-kpi-icon w-10 h-10 rounded-xl border flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-sm">
                <Icon size={20} aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between gap-2">
                <div className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-sans ${valCls}`}>{val}</div>
                <span className="fin-deposit-kpi-chip text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full border">
                  {chip}
                </span>
              </div>
              <p className={`mt-1 text-xs ${subCls}`}>{sub}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
