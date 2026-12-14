'use client';

import '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceStyles.css';
import { CheckCircle2, Clock, Layers, Wrench } from 'lucide-react';

interface ManagerAssetsMaintenanceKpisProps {
  totalLogs: number;
  pendingCount: number;
  inProgressCount: number;
  completedCount: number;
  totalCostFormatted: string;
  completedPct: number;
  inProgressPct: number;
  pendingPct: number;
  labels: {
    pending: string;
    inProgress: string;
    completed: string;
  };
}

export function ManagerAssetsMaintenanceKpis({
  totalLogs,
  pendingCount,
  inProgressCount,
  completedCount,
  totalCostFormatted,
  completedPct,
  inProgressPct,
  pendingPct,
  labels,
}: ManagerAssetsMaintenanceKpisProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="group relative overflow-hidden p-5 rounded-2xl border border-primary mm-kpi-indigo shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-primary hover:shadow-xl flex items-center justify-between cursor-default select-none">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-primary-text opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
            <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Work Orders</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-on-primary mt-1 font-sans">{totalLogs}</p>
            <span className="text-micro text-text-secondary font-medium">Registered service logs</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-primary-soft text-primary-text border border-primary flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
            <Layers size={22} />
          </div>
        </div>

        <div className="group relative overflow-hidden p-5 rounded-2xl border border-warning mm-kpi-amber shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning hover:shadow-xl flex items-center justify-between cursor-default select-none">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-warning-text opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
            <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <p className="text-xs font-semibold text-warning-text uppercase tracking-wider">{labels.pending}</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-warning-text mt-1 font-sans">{pendingCount}</p>
            <span className="text-micro text-warning-text opacity-75 font-medium">Awaiting service start</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
            <Clock size={22} />
          </div>
        </div>

        <div className="group relative overflow-hidden p-5 rounded-2xl border border-info mm-kpi-sky shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-info hover:shadow-xl flex items-center justify-between cursor-default select-none">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-info-text opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
            <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <p className="text-xs font-semibold text-info-text uppercase tracking-wider">{labels.inProgress}</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-info-text mt-1 font-sans">{inProgressCount}</p>
            <span className="text-micro text-info-text opacity-75 font-medium">Under active technician repair</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
            <Wrench size={22} />
          </div>
        </div>

        <div className="group relative overflow-hidden p-5 rounded-2xl border border-success mm-kpi-emerald shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success hover:shadow-xl flex items-center justify-between cursor-default select-none">
          <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-success-text opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
            <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div className="relative z-10">
            <p className="text-xs font-semibold text-success-text uppercase tracking-wider">{labels.completed} ({completedCount})</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-success-text mt-1 font-mono">{totalCostFormatted}</p>
            <span className="text-micro text-success-text opacity-75 font-medium">Total settled repair cost</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
            <CheckCircle2 size={22} />
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-xs sm:text-sm font-semibold text-text-primary">Maintenance Work Orders & Status Resolution</h3>
          <span className="text-xs text-text-secondary font-medium">{totalLogs} Total Service Tickets Recorded</span>
        </div>
        <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-surface-highlight">
          <div className={`bg-success-bg h-full motion-safe:transition-all motion-safe:duration-slow mgr-dynamic-width-${Math.min(100, Math.max(0, Math.round(completedPct)))}`} title={`Completed (${completedPct}%)`} />
          <div className={`bg-info-bg h-full motion-safe:transition-all motion-safe:duration-slow mgr-dynamic-width-${Math.min(100, Math.max(0, Math.round(inProgressPct)))}`} title={`In Progress (${inProgressPct}%)`} />
          <div className={`bg-warning-bg h-full motion-safe:transition-all motion-safe:duration-slow mgr-dynamic-width-${Math.min(100, Math.max(0, Math.round(pendingPct)))}`} title={`Pending (${pendingPct}%)`} />
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-text-secondary pt-1">
          <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-success-bg" /> Completed ({completedPct}%)</span>
          <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-info-bg" /> In Progress ({inProgressPct}%)</span>
          <span className="flex items-center gap-1.5 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-warning-bg" /> Pending ({pendingPct}%)</span>
        </div>
      </div>
    </>
  );
}
