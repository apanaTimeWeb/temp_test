'use client';

import type { AdminFinanceSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { formatAdminFinanceSecurityDepositsCurrency } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/formatAdminFinanceSecurityDepositsCurrency';
import { AlertCircle, ArrowDownLeft, ShieldCheck, Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface AdminFinanceSecurityDepositsKpisProps {
  deposits: AdminFinanceSecurityDeposit[];
  timeHorizonLabel: string;
}

export function AdminFinanceSecurityDepositsKpis({
  deposits,
  timeHorizonLabel,
}: AdminFinanceSecurityDepositsKpisProps) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const currency = deposits.find((d) => d.currency)?.currency ?? 'INR';
  const scopedDeposits = deposits.filter((d) => (d.currency ?? currency) === currency);
  const decimals = (() => {
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      return 2;
    }
  })();

  const totalEscrow = scopedDeposits
    .filter((d) => d.status === 'held')
    .reduce((acc, d) => acc + (d.depositAmount - (d.deductionAmount || 0)), 0);

  const forfeitedList = scopedDeposits.filter((d) => d.status === 'forfeited');
  const forfeitedCount = forfeitedList.length;
  const forfeitedAmount = forfeitedList.reduce((acc, d) => acc + d.depositAmount, 0);

  const totalDeductions = scopedDeposits.reduce((acc, d) => acc + (d.deductionAmount || 0), 0);

  const refundedList = scopedDeposits.filter((d) => d.status === 'refunded');
  const refundedCount = refundedList.length;
  const refundedAmount = refundedList.reduce(
    (acc, d) => acc + (d.depositAmount - (d.deductionAmount || 0)),
    0
  );

  const isScoped = timeHorizonLabel !== 'All Time';

  const CARDS = [
    {
      title: t('ESCROW_POOL'),
      subtitle: tl('KPI_ESCROW_SUB', 'Secured caution funds held in vault'),
      value: formatAdminFinanceSecurityDepositsCurrency(totalEscrow, decimals, currency),
      surfaceCls: 'admin-kpi-surface--primary',
      chip: isScoped ? timeHorizonLabel : t('IN_ESCROW'),
      chipCls: 'bg-primary-subtle text-primary-text border-border-focus',
      icon: ShieldCheck,
      iconCls: 'bg-primary-subtle text-primary-text border-border-focus',
      stroke: 'var(--chart-primary)',
      valColor: 'text-text-primary',
    },
    {
      title: t('FORFEITED_DEPOSITS'),
      subtitle: tl('KPI_FORFEITED_SUB', `Policy violation retentions (${formatAdminFinanceSecurityDepositsCurrency(forfeitedAmount, decimals, currency)})`, { amount: formatAdminFinanceSecurityDepositsCurrency(forfeitedAmount, decimals, currency) }),
      value: tl('KPI_ACCOUNTS_COUNT', `${forfeitedCount} Accounts`, { count: forfeitedCount }),
      surfaceCls: 'admin-kpi-surface--warning',
      chip: t('FORFEITED'),
      chipCls: 'bg-warning-bg text-warning-text border-warning',
      icon: AlertCircle,
      iconCls: 'bg-warning-bg text-warning-text border-warning',
      stroke: 'var(--chart-warning)',
      valColor: 'text-warning-text',
    },
    {
      title: t('DAMAGES_DEDUCTIONS'),
      subtitle: tl('KPI_DAMAGES_SUB', 'Key lost, chair/desk damage recovery'),
      value: formatAdminFinanceSecurityDepositsCurrency(totalDeductions, decimals, currency),
      surfaceCls: 'admin-kpi-surface--danger',
      chip: t('DAMAGE_RECOVERY'),
      chipCls: 'bg-danger-bg text-danger-text border-danger',
      icon: Wallet,
      iconCls: 'bg-danger-bg text-danger-text border-danger',
      stroke: 'var(--chart-danger)',
      valColor: 'text-danger-text',
    },
    {
      title: t('DISBURSED_REFUNDS'),
      subtitle: tl('KPI_REFUNDED_SUB', `Returned to checkout students (${formatAdminFinanceSecurityDepositsCurrency(refundedAmount, decimals, currency)})`, { amount: formatAdminFinanceSecurityDepositsCurrency(refundedAmount, decimals, currency) }),
      value: tl('KPI_RETURNED_COUNT', `${refundedCount} Returned`, { count: refundedCount }),
      surfaceCls: 'admin-kpi-surface--success',
      chip: t('DISBURSED'),
      chipCls: 'bg-success-bg text-success-text border-success',
      icon: ArrowDownLeft,
      iconCls: 'bg-success-bg text-success-text border-success',
      stroke: 'var(--chart-success)',
      valColor: 'text-success-text',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {CARDS.map(
        ({
          title,
          subtitle,
          value,
          surfaceCls,
          chip,
          chipCls,
          icon: Icon,
          iconCls,
          stroke,
          valColor,
        }) => (
          <div
            key={title}
            className={`group relative overflow-hidden p-5 rounded-2xl border shadow-card motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-[1.01] flex flex-col justify-between ${surfaceCls}`}
          >
            <svg
              aria-hidden="true"
              className="absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none"
              viewBox="0 0 150 45"
            >
              <path
                d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6"
                fill="none"
                stroke={stroke}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-3">
                <div
                  className={`p-2.5 rounded-xl border motion-safe:transition-transform motion-safe:group-hover:scale-110 shadow-card ${iconCls}`}
                >
                  <Icon size={18} aria-hidden="true" />
                </div>
                <span
                  className={`text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${chipCls}`}
                >
                  {chip}
                </span>
              </div>
              <div>
                <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                  {title}
                </p>
                <h3 className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-sans tabular-nums ${valColor}`}>
                  {value}
                </h3>
                <p className="text-xs text-text-secondary mt-1">{subtitle}</p>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
}
export default AdminFinanceSecurityDepositsKpis;
