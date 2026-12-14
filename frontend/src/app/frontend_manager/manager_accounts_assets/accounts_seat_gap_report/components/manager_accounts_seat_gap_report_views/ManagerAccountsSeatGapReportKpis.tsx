'use client';

import '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_styles/ManagerAccountsSeatGapReportStyles.css';
import { AlertTriangle, Clock, IndianRupee, Wrench } from 'lucide-react';

interface ManagerAccountsSeatGapReportKpisProps {
  visibleCount: number;
  totalLossFormatted: string;
  avgGapDays: number;
  maintenanceCount: number;
  labels: {
    totalGapSeats: string;
    revenueLoss: string;
    avgGapDays: string;
    underMaintenance: string;
  };
}

export function ManagerAccountsSeatGapReportKpis({
  visibleCount,
  totalLossFormatted,
  avgGapDays,
  maintenanceCount,
  labels,
}: ManagerAccountsSeatGapReportKpisProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="group relative overflow-hidden p-5 rounded-2xl border border-danger-bg sgr-kpi-rose shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-danger-bg hover:shadow-xl flex items-center justify-between cursor-default select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-danger dark:text-danger opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <p className="text-xs font-semibold text-danger dark:text-danger uppercase tracking-wider">{labels.totalGapSeats}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-danger dark:text-danger mt-1 font-sans">{visibleCount}</p>
          <span className="text-micro text-text-secondary dark:text-text-secondary font-medium">Unallocated vacant seats</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-danger-bg text-danger dark:text-danger border border-danger-bg flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <AlertTriangle size={22} />
        </div>
      </div>

      <div className="group relative overflow-hidden p-5 rounded-2xl border border-warning-bg sgr-kpi-amber shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning-bg hover:shadow-xl flex items-center justify-between cursor-default select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-warning dark:text-warning opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <p className="text-xs font-semibold text-warning dark:text-warning uppercase tracking-wider">{labels.revenueLoss}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-warning dark:text-warning font-mono mt-1">{totalLossFormatted}</p>
          <span className="text-micro text-text-secondary dark:text-text-secondary font-medium">Accumulated opportunity loss</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-warning-bg text-warning dark:text-warning border border-warning-bg flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <IndianRupee size={22} />
        </div>
      </div>

      <div className="group relative overflow-hidden p-5 rounded-2xl border border-info sgr-kpi-cyan shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-info hover:shadow-xl flex items-center justify-between cursor-default select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-info-text opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <p className="text-xs font-semibold text-info-text uppercase tracking-wider">{labels.avgGapDays}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-info-text mt-1 font-sans">{avgGapDays} Days</p>
          <span className="text-micro text-info-text font-medium opacity-80">Mean vacancy duration</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <Clock size={22} />
        </div>
      </div>

      <div className="group relative overflow-hidden p-5 rounded-2xl border border-primary sgr-kpi-purple shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-primary hover:shadow-xl flex items-center justify-between cursor-default select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-28 h-14 text-primary-text opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <p className="text-xs font-semibold text-primary-text uppercase tracking-wider">{labels.underMaintenance}</p>
          <p className="text-2xl sm:text-3xl font-extrabold text-primary-text mt-1 font-sans">{maintenanceCount}</p>
          <span className="text-micro text-primary-text font-medium opacity-80">Temporarily unavailable</span>
        </div>
        <div className="w-11 h-11 rounded-xl bg-primary-soft text-primary-text border border-primary flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <Wrench size={22} />
        </div>
      </div>
    </div>
  );
}
