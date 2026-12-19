'use client';
// RESPONSIBILITY: KPI cards and status-resolution progress bar for manager assets_maintenance.
import '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceStyles.css';
import { CheckCircle2, Clock, Layers, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAssetsMaintenanceKpisProps {
  totalLogs: number;
  pendingCount: number;
  inProgressCount: number;
  completedCount: number;
  totalCostFormatted: string;
  completedPct: number;
  inProgressPct: number;
  pendingPct: number;
  labels: { pending: string; inProgress: string; completed: string };
}

export function ManagerAssetsMaintenanceKpis({
  totalLogs, pendingCount, inProgressCount, completedCount, totalCostFormatted,
  completedPct, inProgressPct, pendingPct, labels,
}: ManagerAssetsMaintenanceKpisProps) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-info mm-kpi-indigo shadow-card flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-info-text uppercase tracking-wider">{tUi('kpi_total_orders')}</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-text-primary mt-1">{totalLogs}</p>
            <span className="text-xs text-text-secondary font-medium">{tUi('kpi_total_orders_hint')}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-primary-subtle text-primary-text border border-border flex items-center justify-center shrink-0">
            <Layers size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-warning mm-kpi-amber shadow-card flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-warning-text uppercase tracking-wider">{labels.pending}</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-warning-text mt-1">{pendingCount}</p>
            <span className="text-xs text-warning-text font-medium">{tUi('kpi_pending_hint')}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
            <Clock size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-info mm-kpi-sky shadow-card flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-info-text uppercase tracking-wider">{labels.inProgress}</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-info-text mt-1">{inProgressCount}</p>
            <span className="text-xs text-info-text font-medium">{tUi('kpi_in_progress_hint')}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0">
            <Wrench size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-success mm-kpi-emerald shadow-card flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-success-text uppercase tracking-wider">{labels.completed} ({completedCount})</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-success-text mt-1 font-mono">{totalCostFormatted}</p>
            <span className="text-xs text-success-text font-medium">{tUi('kpi_completed_hint')}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-card border border-border shadow-card space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-xs sm:text-sm font-semibold text-text-primary">{tUi('resolution_summary_title')}</h3>
          <span className="text-xs text-text-secondary font-medium">{tUi('resolution_summary_count', { count: totalLogs })}</span>
        </div>
        <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-surface-highlight" role="presentation">
          <div className={`bg-success h-full motion-safe:transition-all mgr-dynamic-width-${Math.min(100, Math.max(0, Math.round(completedPct)))}`} title={`${labels.completed} (${completedPct}%)`} />
          <div className={`bg-info h-full motion-safe:transition-all mgr-dynamic-width-${Math.min(100, Math.max(0, Math.round(inProgressPct)))}`} title={`${labels.inProgress} (${inProgressPct}%)`} />
          <div className={`bg-warning h-full motion-safe:transition-all mgr-dynamic-width-${Math.min(100, Math.max(0, Math.round(pendingPct)))}`} title={`${labels.pending} (${pendingPct}%)`} />
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-text-secondary pt-1">
          <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" /> {labels.completed} ({completedPct}%)</span>
          <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-info" aria-hidden="true" /> {labels.inProgress} ({inProgressPct}%)</span>
          <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-warning" aria-hidden="true" /> {labels.pending} ({pendingPct}%)</span>
        </div>
      </div>
    </>
  );
}
