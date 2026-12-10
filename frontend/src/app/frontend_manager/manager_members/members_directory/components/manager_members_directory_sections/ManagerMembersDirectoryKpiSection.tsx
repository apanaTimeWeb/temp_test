// RESPONSIBILITY: Render the members directory kpi section section of the components feature. It does not own backend persistence or cross-feature business logic.
import '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_styles/ManagerMembersDirectoryStyles.css';
import type { ManagerMembersDirectoryKpiSectionProps, ManagerMembersDirectoryTab } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { UserCheck,UserMinus,Users,UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function ManagerMembersDirectoryKpiSection({
  totalMembers,
  activeMembers,
  expiredMembers,
  suspendedMembers,
  activeTab,
  onSelectTab,
  timeHorizonLabel = 'All Time',
}: ManagerMembersDirectoryKpiSectionProps) {
  const tManagerUi = useTranslations('manager.manager_member_directory.ui');
  const activeRate = totalMembers > 0 ? `${Math.round((activeMembers / totalMembers) * 100)}%` : '0%';

  const kpis = [
    {
      id: 'total',
      tab: 'All Members' as ManagerMembersDirectoryTab,
      label: tManagerUi('kpi_total_members'),
      value: totalMembers,
      icon: Users,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      iconBg: 'bg-indigo-500/15 dark:bg-indigo-500/20 border border-indigo-500/30 dark:border-indigo-500/40',
      valueColor: 'text-slate-900 dark:text-white',
      badge: timeHorizonLabel,
      badgeStyle: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30',
      subtext: 'All registered members',
      strokeClass: 'text-indigo-500 dark:text-indigo-400',
      unselectedBg: 'border-indigo-500/30 md-kpi-total-idle hover:border-indigo-400/60 shadow-lg shadow-slate-200/60 dark:shadow-indigo-950/10 dark:shadow-indigo-950/30',
      activeBorder: 'border-2 border-indigo-500 dark:border-indigo-400 shadow-xl shadow-indigo-500/20 dark:shadow-indigo-500/40 md-kpi-total-active',
      activeTopBar: 'bg-indigo-500 dark:bg-indigo-400 md-kpi-total-bar',
      activeTag: 'bg-indigo-500/20 dark:bg-indigo-500/30 text-indigo-700 dark:text-indigo-300 border border-indigo-400/50',
    },
    {
      id: 'active',
      tab: 'Active Members' as ManagerMembersDirectoryTab,
      label: tManagerUi('member_status_active'),
      value: activeMembers,
      icon: UserCheck,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      iconBg: 'bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 dark:border-emerald-500/40',
      valueColor: 'text-emerald-700 dark:text-emerald-400',
      badge: `${activeRate} Active`,
      badgeStyle: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
      subtext: 'Valid subscriptions',
      strokeClass: 'text-emerald-500 dark:text-emerald-400',
      unselectedBg: 'border-emerald-500/30 md-kpi-active-idle hover:border-emerald-400/60 shadow-lg shadow-slate-200/60 dark:shadow-emerald-950/10 dark:shadow-emerald-950/30',
      activeBorder: 'border-2 border-emerald-500 dark:border-emerald-400 shadow-xl shadow-emerald-500/20 dark:shadow-emerald-500/40 md-kpi-active-sel',
      activeTopBar: 'bg-emerald-500 dark:bg-emerald-400 md-kpi-active-bar',
      activeTag: 'bg-emerald-500/20 dark:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border border-emerald-400/50',
    },
    {
      id: 'expired',
      tab: 'Expired Members' as ManagerMembersDirectoryTab,
      label: tManagerUi('member_status_expired'),
      value: expiredMembers,
      icon: UserX,
      iconColor: 'text-rose-600 dark:text-rose-400',
      iconBg: 'bg-rose-500/15 dark:bg-rose-500/20 border border-rose-500/30 dark:border-rose-500/40',
      valueColor: expiredMembers > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white',
      badge: expiredMembers > 0 ? `${expiredMembers} Expired` : '0 Expired',
      badgeStyle: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30',
      subtext: 'Needs renewal',
      strokeClass: 'text-rose-500 dark:text-rose-400',
      unselectedBg: 'border-rose-500/30 md-kpi-expired-idle hover:border-rose-400/60 shadow-lg shadow-slate-200/60 dark:shadow-rose-950/10 dark:shadow-rose-950/30',
      activeBorder: 'border-2 border-rose-500 dark:border-rose-400 shadow-xl shadow-rose-500/20 dark:shadow-rose-500/40 md-kpi-expired-sel',
      activeTopBar: 'bg-rose-500 dark:bg-rose-400 md-kpi-expired-bar',
      activeTag: 'bg-rose-500/20 dark:bg-rose-500/30 text-rose-700 dark:text-rose-300 border border-rose-400/50',
    },
    {
      id: 'suspended',
      tab: 'Suspended Members' as ManagerMembersDirectoryTab,
      label: tManagerUi('member_status_suspended'),
      value: suspendedMembers,
      icon: UserMinus,
      iconColor: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 dark:border-amber-500/40',
      valueColor: suspendedMembers > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-white',
      badge: suspendedMembers > 0 ? `${suspendedMembers} On Hold` : '0 On Hold',
      badgeStyle: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
      subtext: 'Account on hold',
      strokeClass: 'text-amber-500 dark:text-amber-400',
      unselectedBg: 'border-amber-500/30 md-kpi-suspended-idle hover:border-amber-400/60 shadow-lg shadow-slate-200/60 dark:shadow-amber-950/10 dark:shadow-amber-950/30',
      activeBorder: 'border-2 border-amber-500 dark:border-amber-400 shadow-xl shadow-amber-500/20 dark:shadow-amber-500/40 md-kpi-suspended-sel',
      activeTopBar: 'bg-amber-500 dark:bg-amber-400 md-kpi-suspended-bar',
      activeTag: 'bg-amber-500/20 dark:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-400/50',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 mb-6 w-full max-w-full min-w-0 px-1 py-1">
      {kpis.map((kpi) => {
        const isSelected = activeTab === kpi.tab;
        return (
          <button
            key={kpi.id}
            type="button"
            data-testid={`manager-kpi-card-${kpi.id}`}
            onClick={() => onSelectTab?.(kpi.tab)}
            className={`group relative overflow-hidden rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 text-left motion-safe:transition-all motion-safe:duration-slow cursor-pointer ${
              isSelected
                ? `${kpi.activeBorder} scale-[1.01] -translate-y-0.5 z-10 opacity-100 shadow-xl`
                : `${kpi.unselectedBg} opacity-85 hover:opacity-100 hover:scale-[1.01]`
            }`}
            title={`Quick filter: ${kpi.label}`}
          >
            {/* Top glowing accent bar when selected */}
            {isSelected && (
              <div className={`absolute top-0 left-0 right-0 h-1 ${kpi.activeTopBar}`} />
            )}

            {/* Decorative Sparkline */}
            <svg aria-hidden="true" className={`absolute bottom-0 right-0 w-28 h-14 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none ${kpi.strokeClass}`} viewBox="0 0 150 45">
              <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>

            <div className="flex items-center justify-between gap-2 min-w-0 relative z-10">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`text-xs font-semibold uppercase tracking-wider truncate ${isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                  {kpi.label}
                </span>
                {isSelected && (
                  <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 ${kpi.activeTag}`}>
                    Active
                  </span>
                )}
              </div>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs shrink-0 motion-safe:transition-transform group-hover:scale-110 ${kpi.iconBg} ${kpi.iconColor}`}>
                <kpi.icon size={18} />
              </div>
            </div>

            <div className="relative z-10">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  data-testid={kpi.id === 'total' ? 'manager-members-total-count' : `manager-members-${kpi.id}-count`}
                  className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-sans ${kpi.valueColor}`}
                >
                  {kpi.value}
                </span>
                <span className={`text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${kpi.badgeStyle}`}>
                  {kpi.badge}
                </span>
              </div>
              <p className={`mt-1 text-xs truncate ${isSelected ? 'text-slate-700 dark:text-slate-200 font-medium' : 'text-slate-600 dark:text-slate-400'}`}>
                {kpi.subtext}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
