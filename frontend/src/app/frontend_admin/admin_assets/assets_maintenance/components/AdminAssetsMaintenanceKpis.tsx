// RESPONSIBILITY: Four semantic KPI cards for admin assets maintenance totals and completed cost.
// FLOW: AdminAssetsMaintenancePage -> AdminAssetsMaintenanceKpis

'use client';

import type { AdminAssetMaintenanceKpis } from '@/app/frontend_admin/admin_assets/assets_maintenance/types/AdminAssetsMaintenanceTypes';
import { formatMinorCurrency } from '@/app/frontend_admin/admin_assets/assets_maintenance/utils/adminAssetsMaintenanceFormatters';
import { CheckCircle2, ClipboardList, Clock, Wrench } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

interface AdminAssetsMaintenanceKpisProps {
  kpis: AdminAssetMaintenanceKpis | null;
}

export function AdminAssetsMaintenanceKpis({ kpis }: AdminAssetsMaintenanceKpisProps) {
  const t = useTranslations('ADMIN_ASSETS_MAINTENANCE.KPIS');
  const locale = useLocale() === 'hi' ? 'hi-IN' : 'en-IN';

  const totalLogs = kpis?.totalLogs ?? 0;
  const pendingCount = kpis?.pendingCount ?? 0;
  const inProgressCount = kpis?.inProgressCount ?? 0;
  const completedCount = kpis?.completedCount ?? 0;
  const completedCost = formatMinorCurrency(kpis?.completedCostMinor ?? '0', kpis?.currency ?? 'INR', locale);

  const cards = [
    {
      id: 'total',
      label: t('TOTAL_LOGS'),
      value: String(totalLogs),
      sub: t('TOTAL_LOGS_SUB'),
      icon: ClipboardList,
      surfaceCls: 'admin-kpi-surface--primary',
      iconCls: 'bg-primary-subtle border-border-focus text-primary-text',
    },
    {
      id: 'pending',
      label: t('PENDING'),
      value: String(pendingCount),
      sub: t('PENDING_SUB'),
      icon: Clock,
      surfaceCls: 'admin-kpi-surface--warning',
      iconCls: 'bg-warning-bg border-warning text-warning-text',
    },
    {
      id: 'in-progress',
      label: t('IN_PROGRESS'),
      value: String(inProgressCount),
      sub: t('IN_PROGRESS_SUB'),
      icon: Wrench,
      surfaceCls: 'admin-kpi-surface--info',
      iconCls: 'bg-info-bg border-info text-info-text',
    },
    {
      id: 'completed-cost',
      label: t('COMPLETED_COST'),
      value: completedCost,
      sub: t('COMPLETED_COUNT', { count: completedCount }),
      icon: CheckCircle2,
      surfaceCls: 'admin-kpi-surface--success',
      iconCls: 'bg-success-bg border-success text-success-text',
    },
  ];

  return (
    <section
      data-testid="admin_assets_maintenance-kpis-grid"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            data-testid={`admin_assets_maintenance-kpi-${card.id}`}
            className={`min-w-0 rounded-2xl border p-5 shadow-card ${card.surfaceCls}`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                {card.label}
              </span>
              <div
                aria-hidden="true"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${card.iconCls}`}
              >
                <Icon size={18} strokeWidth={2} />
              </div>
            </div>
            <div className="mt-3 text-2xl font-extrabold tabular-nums tracking-tight text-text-primary sm:text-3xl">
              {card.value}
            </div>
            <p className="mt-2 border-t border-border pt-2 text-xs text-text-secondary">{card.sub}</p>
          </div>
        );
      })}
    </section>
  );
}

export default AdminAssetsMaintenanceKpis;
