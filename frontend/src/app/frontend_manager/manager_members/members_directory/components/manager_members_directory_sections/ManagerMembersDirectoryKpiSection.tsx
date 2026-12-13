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
      iconColor: 'text-primary',
      iconBg: 'bg-primary-subtle border border-primary/30',
      valueColor: 'text-primary',
      badge: timeHorizonLabel,
      badgeStyle: 'bg-primary-subtle text-primary border border-primary/30',
      subtext: 'All registered members',
      strokeClass: 'text-primary',
      unselectedBg: 'border-primary/30 md-kpi-total-idle hover:border-primary/60 shadow-lg',
      activeBorder: 'border-2 border-primary shadow-xl md-kpi-total-active',
      activeTopBar: 'bg-primary md-kpi-total-bar',
      activeTag: 'bg-primary-subtle text-primary border border-primary/50',
    },
    {
      id: 'active',
      tab: 'Active Members' as ManagerMembersDirectoryTab,
      label: tManagerUi('member_status_active'),
      value: activeMembers,
      icon: UserCheck,
      iconColor: 'text-success',
      iconBg: 'bg-success-bg border border-success/30',
      valueColor: 'text-success',
      badge: `${activeRate} Active`,
      badgeStyle: 'bg-success-bg text-success border border-success/30',
      subtext: 'Valid subscriptions',
      strokeClass: 'text-success',
      unselectedBg: 'border-success/30 md-kpi-active-idle hover:border-success/60 shadow-lg',
      activeBorder: 'border-2 border-success shadow-xl md-kpi-active-sel',
      activeTopBar: 'bg-success md-kpi-active-bar',
      activeTag: 'bg-success-bg text-success border border-success/50',
    },
    {
      id: 'expired',
      tab: 'Expired Members' as ManagerMembersDirectoryTab,
      label: tManagerUi('member_status_expired'),
      value: expiredMembers,
      icon: UserX,
      iconColor: 'text-danger',
      iconBg: 'bg-danger-bg border border-danger/30',
      valueColor: expiredMembers > 0 ? 'text-danger' : 'text-primary',
      badge: expiredMembers > 0 ? `${expiredMembers} Expired` : '0 Expired',
      badgeStyle: 'bg-danger-bg text-danger border border-danger/30',
      subtext: 'Needs renewal',
      strokeClass: 'text-danger',
      unselectedBg: 'border-danger/30 md-kpi-expired-idle hover:border-danger/60 shadow-lg',
      activeBorder: 'border-2 border-danger shadow-xl md-kpi-expired-sel',
      activeTopBar: 'bg-danger md-kpi-expired-bar',
      activeTag: 'bg-danger-bg text-danger border border-danger/50',
    },
    {
      id: 'suspended',
      tab: 'Suspended Members' as ManagerMembersDirectoryTab,
      label: tManagerUi('member_status_suspended'),
      value: suspendedMembers,
      icon: UserMinus,
      iconColor: 'text-warning',
      iconBg: 'bg-warning-bg border border-warning/30',
      valueColor: suspendedMembers > 0 ? 'text-warning' : 'text-primary',
      badge: suspendedMembers > 0 ? `${suspendedMembers} On Hold` : '0 On Hold',
      badgeStyle: 'bg-warning-bg text-warning border border-warning/30',
      subtext: 'Account on hold',
      strokeClass: 'text-warning',
      unselectedBg: 'border-warning/30 md-kpi-suspended-idle hover:border-warning/60 shadow-lg',
      activeBorder: 'border-2 border-warning shadow-xl md-kpi-suspended-sel',
      activeTopBar: 'bg-warning md-kpi-suspended-bar',
      activeTag: 'bg-warning-bg text-warning border border-warning/50',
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
                <span className={`text-xs font-semibold uppercase tracking-wider truncate ${isSelected ? 'text-primary' : 'text-secondary'}`}>
                  {kpi.label}
                </span>
                {isSelected && (
                  <span className={`text-micro font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 ${kpi.activeTag}`}>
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
                <span className={`text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${kpi.badgeStyle}`}>
                  {kpi.badge}
                </span>
              </div>
              <p className={`mt-1 text-xs truncate ${isSelected ? 'text-primary font-medium' : 'text-secondary'}`}>
                {kpi.subtext}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
