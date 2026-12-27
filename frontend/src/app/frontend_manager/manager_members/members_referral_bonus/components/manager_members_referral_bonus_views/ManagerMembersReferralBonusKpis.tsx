'use client';

import type {
  ReferralRow,
  ReferralStatusFilter,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/types/ManagerMembersReferralBonusComponentTypes';
import { parseReferralRupeesToMinor } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusMoney';
import { formatReferralInr } from '@/app/frontend_manager/manager_members/members_referral_bonus/utils/ManagerMembersReferralBonusRenewalAdjustment';
import { Clock, IndianRupee, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface ManagerMembersReferralBonusKpisProps {
  records: ReferralRow[];
  isError?: boolean;
  timeHorizonLabel?: string;
  statusFilter: ReferralStatusFilter;
  onSelectStatusFilter: (status: ReferralStatusFilter) => void;
}

export function ManagerMembersReferralBonusKpis({
  records,
  isError = false,
  timeHorizonLabel = 'All Time',
  statusFilter,
  onSelectStatusFilter,
}: ManagerMembersReferralBonusKpisProps) {
  const tManagerUi = useTranslations('manager.manager_referral_bonus.ui');

  const parseBonusAmount = (val: string | number) => {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    const digits = String(val).replace(/[^0-9.]/g, '');
    const num = parseFloat(digits);
    return Number.isNaN(num) ? 0 : Math.round(num);
  };

  const primaryCurrency = records[0]?.currency || 'INR';
  const totalDistributedMinor = records
    .filter((r) => r.status === 'Credited' || r.status === 'Adjusted in Renewal' || r.status === 'Partial')
    .reduce((sum, r) => {
      if (typeof r.redeemedMinor === 'number' && r.redeemedMinor > 0) return sum + r.redeemedMinor;
      if (typeof r.bonusMinor === 'number') return sum + r.bonusMinor;
      return sum + parseReferralRupeesToMinor(parseBonusAmount(r.bonus));
    }, 0);

  const pendingCount = records.filter((r) => r.status === 'Pending' || r.status === 'Partial').length;
  const creditedCount = records.filter((r) => r.status === 'Credited' || r.status === 'Adjusted in Renewal').length;

  const kpis = [
    {
      id: 'total',
      status: 'All' as const,
      label: tManagerUi('total_referrals'),
      value: isError ? '—' : records.length,
      icon: Users,
      iconColor: 'text-primary-text',
      iconBg: 'bg-primary-subtle border border-primary',
      valueColor: 'text-text-primary',
      badge: timeHorizonLabel || 'All Time',
      badgeStyle: 'bg-primary-subtle text-primary-text border border-primary',
      subtext: 'All referral records',
      strokeClass: 'text-primary-text',
      unselectedBg: 'mref-kpi-indigo',
      activeBorder: 'mref-kpi-indigo-active',
      activeTopBar: 'mref-bar-indigo',
      activeTag: 'bg-primary-subtle text-primary-text border border-primary',
    },
    {
      id: 'pending',
      status: 'Pending' as const,
      label: tManagerUi('pending_approvals'),
      value: isError ? '—' : pendingCount,
      icon: Clock,
      iconColor: 'text-warning-text',
      iconBg: 'bg-warning-bg border border-warning',
      valueColor: !isError && pendingCount > 0 ? 'text-warning-text' : 'text-text-primary',
      badge: isError ? '—' : `${pendingCount} Open`,
      badgeStyle: 'bg-warning-bg text-warning-text border border-warning',
      subtext: 'Pending or partial payout',
      strokeClass: 'text-warning-text',
      unselectedBg: 'mref-kpi-amber',
      activeBorder: 'mref-kpi-amber-active',
      activeTopBar: 'mref-bar-amber',
      activeTag: 'bg-warning-bg text-warning-text border border-warning',
    },
    {
      id: 'credited',
      status: 'Credited' as const,
      label: tManagerUi('total_bonus_distributed'),
      value: isError ? '—' : formatReferralInr(totalDistributedMinor / 100, primaryCurrency),
      icon: IndianRupee,
      iconColor: 'text-success-text',
      iconBg: 'bg-success-bg border border-success',
      valueColor: 'text-success-text',
      badge: isError ? '—' : `${creditedCount} Settled`,
      badgeStyle: 'bg-success-bg text-success-text border border-success',
      subtext: 'Successfully disbursed',
      strokeClass: 'text-success-text',
      unselectedBg: 'mref-kpi-emerald',
      activeBorder: 'mref-kpi-emerald-active',
      activeTopBar: 'mref-bar-emerald',
      activeTag: 'bg-success-bg text-success-text border border-success',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5 mb-6 w-full max-w-full min-w-0 px-1 py-1">
      {kpis.map((kpi) => {
        const isSelected = statusFilter === kpi.status;
        return (
          <button
            key={kpi.id}
            type="button"
            data-testid={`manager-referral-kpi-${kpi.id}`}
            onClick={() => onSelectStatusFilter(kpi.status === 'All' ? 'All' : isSelected ? 'All' : kpi.status)}
            aria-pressed={isSelected}
            className={`group relative overflow-hidden rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3 text-left motion-safe:transition-all motion-safe:duration-slow cursor-pointer ${
              isSelected
                ? `${kpi.activeBorder} scale-[1.01] -translate-y-0.5 z-10 opacity-100 shadow-xl`
                : `${kpi.unselectedBg} opacity-85 hover:opacity-100 hover:scale-[1.01]`
            }`}
            title={`Filter by: ${kpi.label}`}
          >
            {isSelected && <div className={`absolute top-0 left-0 right-0 h-1 ${kpi.activeTopBar}`} />}
            <div className="flex items-center justify-between gap-2 min-w-0 relative z-10">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`text-xs font-semibold uppercase tracking-wider truncate ${isSelected ? 'text-text-primary' : 'text-text-secondary'}`}>
                  {kpi.label}
                </span>
                {isSelected && (
                  <span className={`text-xs font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 ${kpi.activeTag}`}>
                    Active
                  </span>
                )}
              </div>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-card shrink-0 motion-safe:transition-transform group-hover:scale-110 ${kpi.iconBg} ${kpi.iconColor}`}>
                <kpi.icon size={18} />
              </div>
            </div>
            <div className="relative z-10">
              <div className="flex items-baseline justify-between gap-2">
                <span suppressHydrationWarning className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-sans ${kpi.valueColor}`}>
                  {kpi.value}
                </span>
                <span className={`text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${kpi.badgeStyle}`}>
                  {kpi.badge}
                </span>
              </div>
              <p className={`mt-1 text-xs truncate ${isSelected ? 'text-text-primary font-medium' : 'text-text-secondary'}`}>
                {kpi.subtext}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default ManagerMembersReferralBonusKpis;
