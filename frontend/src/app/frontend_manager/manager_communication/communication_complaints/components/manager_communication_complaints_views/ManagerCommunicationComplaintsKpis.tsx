'use client';

import { AlertCircle, CheckCircle2, Clock, Layers } from 'lucide-react';

interface ManagerCommunicationComplaintsKpisProps {
  stats: {
    total: number;
    openCount: number;
    inProgressCount: number;
    resolvedCount: number;
    resolutionRate: number;
  };
}

/** 4-card complaint summary metrics strip (Total, Open, In-Progress, Resolved). */
export function ManagerCommunicationComplaintsKpis({ stats }: ManagerCommunicationComplaintsKpisProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className="mgr-card mc-kpi-indigo group relative overflow-hidden p-4 rounded-2xl border border-primary/40 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-primary/60 hover:shadow-xl flex items-center gap-3.5 select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-primary" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary border border-primary/40 flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <Layers size={20} />
        </div>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-secondary block">Total Lodged</span>
          <span className="text-xl sm:text-2xl font-extrabold text-primary tracking-tight font-sans">{stats.total}</span>
        </div>
      </div>

      <div className="mgr-card mc-kpi-rose group relative overflow-hidden p-4 rounded-2xl border border-danger/40 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-danger/60 hover:shadow-xl flex items-center gap-3.5 select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-danger" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="w-10 h-10 rounded-xl bg-danger/15 text-danger border border-danger/40 flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <AlertCircle size={20} />
        </div>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-danger flex items-center gap-1.5">
            <span>Pending Open</span>
            {stats.openCount > 0 && <span className="w-2 h-2 rounded-full bg-danger motion-safe:animate-pulse" />}
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-danger tracking-tight font-sans">{stats.openCount}</span>
        </div>
      </div>

      <div className="mgr-card mc-kpi-amber group relative overflow-hidden p-4 rounded-2xl border border-warning/40 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning/60 hover:shadow-xl flex items-center gap-3.5 select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-warning" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="w-10 h-10 rounded-xl bg-warning/15 text-warning border border-warning/40 flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <Clock size={20} />
        </div>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-warning block">In-Progress</span>
          <span className="text-xl sm:text-2xl font-extrabold text-warning tracking-tight font-sans">{stats.inProgressCount}</span>
        </div>
      </div>

      <div className="mgr-card mc-kpi-emerald group relative overflow-hidden p-4 rounded-2xl border border-success/40 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success/60 hover:shadow-xl flex items-center gap-3.5 select-none">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none text-success" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="w-10 h-10 rounded-xl bg-success/15 text-success border border-success/40 flex items-center justify-center shrink-0 motion-safe:transition-transform group-hover:scale-110 shadow-xs relative z-10">
          <CheckCircle2 size={20} />
        </div>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-success block">
            Resolved ({stats.resolutionRate}%)
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-success tracking-tight font-sans">{stats.resolvedCount}</span>
        </div>
      </div>
    </div>
  );
}
