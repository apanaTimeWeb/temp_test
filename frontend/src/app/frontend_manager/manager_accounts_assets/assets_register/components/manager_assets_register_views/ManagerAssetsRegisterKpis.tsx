'use client';
// RESPONSIBILITY: KPI summary cards and asset inventory health progress bar.

import '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_styles/ManagerAssetsRegisterStyles.css';
import { CheckCircle2, IndianRupee, Package, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAssetsRegisterKpisProps {
  totalAssets: number;
  activeCount: number;
  maintenanceCount: number;
  totalBookValueFormatted: string;
  activePct: number;
  maintenancePct: number;
  disposedPct: number;
}

export function ManagerAssetsRegisterKpis({
  totalAssets,
  activeCount,
  maintenanceCount,
  totalBookValueFormatted,
  activePct,
  maintenancePct,
  disposedPct,
}: ManagerAssetsRegisterKpisProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');

  const safeActive = Math.min(100, Math.max(0, Math.round(activePct)));
  const safeMaint = Math.min(100, Math.max(0, Math.round(maintenancePct)));
  const safeDisposed = Math.min(100, Math.max(0, Math.round(disposedPct)));

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="group relative overflow-hidden p-5 rounded-2xl border border-primary mar-kpi-indigo shadow-card motion-safe:transition-all hover:border-primary flex items-center justify-between cursor-default">
          <div className="relative z-10 min-w-0">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              {tUi('kpi_total_assets')}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-text-primary mt-1">
              {totalAssets}
            </p>
            <span className="text-xs text-text-secondary font-medium">{tUi('kpi_total_sub')}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-primary-subtle text-primary-text border border-primary flex items-center justify-center shrink-0 shadow-card relative z-10">
            <Package size={20} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div className="group relative overflow-hidden p-5 rounded-2xl border border-success mar-kpi-emerald shadow-card motion-safe:transition-all hover:border-success flex items-center justify-between cursor-default">
          <div className="relative z-10 min-w-0">
            <p className="text-xs font-semibold text-success-text uppercase tracking-wider">
              {tUi('kpi_operational')}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-success-text mt-1">
              {activeCount}
            </p>
            <span className="text-xs text-success-text font-medium">
              {tUi('kpi_operational_sub')}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0 shadow-card relative z-10">
            <CheckCircle2 size={20} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div className="group relative overflow-hidden p-5 rounded-2xl border border-warning mar-kpi-amber shadow-card motion-safe:transition-all hover:border-warning flex items-center justify-between cursor-default">
          <div className="relative z-10 min-w-0">
            <p className="text-xs font-semibold text-warning-text uppercase tracking-wider">
              {tUi('kpi_maintenance')}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-warning-text mt-1">
              {maintenanceCount}
            </p>
            <span className="text-xs text-warning-text font-medium">
              {tUi('kpi_maintenance_sub')}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0 shadow-card relative z-10">
            <Wrench size={20} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>

        <div className="group relative overflow-hidden p-5 rounded-2xl border border-info mar-kpi-sky shadow-card motion-safe:transition-all hover:border-info flex items-center justify-between cursor-default">
          <div className="relative z-10 min-w-0">
            <p className="text-xs font-semibold text-info-text uppercase tracking-wider">
              {tUi('kpi_book_value')}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-info-text font-mono mt-1 break-all">
              {totalBookValueFormatted}
            </p>
            <span className="text-xs text-info-text font-medium">{tUi('kpi_book_value_sub')}</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0 shadow-card relative z-10">
            <IndianRupee size={20} strokeWidth={2} aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-card border border-border shadow-card space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-xs sm:text-sm font-semibold text-text-primary">
            {tUi('health_title')}
          </h3>
          <span className="text-xs text-text-secondary font-medium">
            {tUi('health_total_label', { count: totalAssets })}
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-surface-highlight">
          <div
            className={`bg-success h-full motion-safe:transition-all mgr-dynamic-width-${safeActive}`}
            title={tUi('health_active_pct', { pct: safeActive })}
          />
          <div
            className={`bg-warning h-full motion-safe:transition-all mgr-dynamic-width-${safeMaint}`}
            title={tUi('health_maintenance_pct', { pct: safeMaint })}
          />
          <div
            className={`bg-text-secondary h-full motion-safe:transition-all mgr-dynamic-width-${safeDisposed}`}
            title={tUi('health_disposed_pct', { pct: safeDisposed })}
          />
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-text-secondary pt-1">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
            {tUi('health_active_pct', { pct: safeActive })}
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-warning" aria-hidden="true" />
            {tUi('health_maintenance_pct', { pct: safeMaint })}
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-text-secondary" aria-hidden="true" />
            {tUi('health_disposed_pct', { pct: safeDisposed })}
          </span>
        </div>
      </div>
    </>
  );
}
