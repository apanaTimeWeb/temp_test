'use client';

import type { AdminFinanceSecurityDeposit } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { formatAdminFinanceSecurityDepositsCurrency } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/formatAdminFinanceSecurityDepositsCurrency';
import { AlertCircle, ArrowDownLeft, ShieldCheck, Wallet } from 'lucide-react';

export interface AdminFinanceSecurityDepositsKpisProps {
  deposits: AdminFinanceSecurityDeposit[];
  timeHorizonLabel: string;
}

export function AdminFinanceSecurityDepositsKpis({
  deposits,
  timeHorizonLabel,
}: AdminFinanceSecurityDepositsKpisProps) {
  const currency = deposits.find((d) => d.currency)?.currency ?? 'INR';

  const totalEscrow = deposits
    .filter((d) => d.status === 'held')
    .reduce((acc, d) => acc + (d.depositAmount - (d.deductionAmount || 0)), 0);

  const forfeitedList = deposits.filter((d) => d.status === 'forfeited');
  const forfeitedCount = forfeitedList.length;
  const forfeitedAmount = forfeitedList.reduce((acc, d) => acc + d.depositAmount, 0);

  const totalDeductions = deposits.reduce((acc, d) => acc + (d.deductionAmount || 0), 0);

  const refundedList = deposits.filter((d) => d.status === 'refunded');
  const refundedCount = refundedList.length;
  const refundedAmount = refundedList.reduce(
    (acc, d) => acc + (d.depositAmount - (d.deductionAmount || 0)),
    0
  );

  const isScoped = timeHorizonLabel !== 'All Time';

  const CARDS = [
    {
      title: 'Active Escrow Pool',
      subtitle: 'Secured caution funds held in vault',
      value: formatAdminFinanceSecurityDepositsCurrency(totalEscrow, 0, currency),
      surfaceCls: 'admin-kpi-surface--primary',
      chip: isScoped ? timeHorizonLabel : 'In Escrow',
      chipCls: 'bg-primary-subtle text-primary-text border-border-focus',
      icon: ShieldCheck,
      iconCls: 'bg-primary-subtle text-primary-text border-border-focus',
      stroke: 'var(--chart-primary)',
      valColor: 'text-text-primary',
    },
    {
      title: 'Forfeited Deposits',
      subtitle: `Policy violation retentions (${formatAdminFinanceSecurityDepositsCurrency(forfeitedAmount, 0, currency)})`,
      value: `${forfeitedCount} Accounts`,
      surfaceCls: 'admin-kpi-surface--warning',
      chip: 'Forfeited',
      chipCls: 'bg-warning-bg text-warning-text border-warning',
      icon: AlertCircle,
      iconCls: 'bg-warning-bg text-warning-text border-warning',
      stroke: 'var(--chart-warning)',
      valColor: 'text-warning-text',
    },
    {
      title: 'Damage & Deductions',
      subtitle: 'Key lost, chair/desk damage recovery',
      value: formatAdminFinanceSecurityDepositsCurrency(totalDeductions, 0, currency),
      surfaceCls: 'admin-kpi-surface--danger',
      chip: 'Penalty Recovery',
      chipCls: 'bg-danger-bg text-danger-text border-danger',
      icon: Wallet,
      iconCls: 'bg-danger-bg text-danger-text border-danger',
      stroke: 'var(--chart-danger)',
      valColor: 'text-danger-text',
    },
    {
      title: 'Disbursed Refunds',
      subtitle: `Returned to checkout students (${formatAdminFinanceSecurityDepositsCurrency(refundedAmount, 0, currency)})`,
      value: `${refundedCount} Returned`,
      surfaceCls: 'admin-kpi-surface--success',
      chip: 'Disbursed',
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
                <h3 className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-sans ${valColor}`}>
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
