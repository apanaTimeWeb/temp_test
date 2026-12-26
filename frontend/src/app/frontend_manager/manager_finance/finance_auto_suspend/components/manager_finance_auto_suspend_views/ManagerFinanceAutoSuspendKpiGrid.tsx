'use client';

import type { ManagerFinanceAutoSuspendConfig as Config } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { Ban, RotateCcw, Settings, UserCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerFinanceAutoSuspendKpiGridProps {
  config: Config;
  hasError?: boolean;
  labels: {
    daysBeforeSuspend: string;
    currentlySuspended: string;
    autoRestoredMonth: string;
    manualRestores: string;
  };
}

export default function ManagerFinanceAutoSuspendKpiGrid({ config, hasError = false, labels }: ManagerFinanceAutoSuspendKpiGridProps) {
  const tManagerUi = useTranslations('manager.manager_auto_suspend.ui');

  const kpiCards = [
    {
      label: labels.daysBeforeSuspend,
      value: hasError ? '—' : tManagerUi('kpi_days_value', { count: config?.daysBeforeSuspend ?? 0 }),
      icon: Settings,
      chip: tManagerUi('kpi_chip_threshold'),
      variant: 'sky' as const,
    },
    {
      label: labels.currentlySuspended,
      value: hasError ? '—' : tManagerUi('kpi_students_value', { count: config?.currentlySuspended ?? 0 }),
      icon: Ban,
      chip: tManagerUi('kpi_chip_active_suspensions'),
      variant: 'rose' as const,
    },
    {
      label: labels.autoRestoredMonth,
      value: hasError ? '—' : tManagerUi('kpi_restored_value', { count: config?.autoRestoredThisMonth ?? 0 }),
      icon: RotateCcw,
      chip: tManagerUi('kpi_chip_auto_settled'),
      variant: 'emerald' as const,
    },
    {
      label: labels.manualRestores,
      value: hasError ? '—' : tManagerUi('kpi_overrides_value', { count: config?.manualRestores ?? 0 }),
      icon: UserCheck,
      chip: tManagerUi('kpi_chip_manager_action'),
      variant: 'purple' as const,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpiCards.map(({ label, value, icon: Icon, chip, variant }) => (
        <div
          key={label}
          className={`fin-autosuspend-kpi-card fin-autosuspend-kpi-card--${variant} group relative overflow-hidden p-5 rounded-2xl border motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between`}
        >
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-3">
              <div className="fin-autosuspend-kpi-icon p-2.5 rounded-xl border motion-safe:transition-transform group-hover:scale-110 shadow-sm">
                <Icon size={18} aria-hidden="true" />
              </div>
              <span className="fin-autosuspend-kpi-chip text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border">
                {chip}
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">{label}</p>
              <h3 className="fin-autosuspend-kpi-value text-2xl sm:text-3xl font-extrabold tracking-tight font-sans">{value}</h3>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
