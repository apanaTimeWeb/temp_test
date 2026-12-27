'use client';
import { GitBranch,GraduationCap,UserPlus,Users } from 'lucide-react';

interface ManagerMembersEnquiriesKpisProps {
  stats: {
    total: number;
    newLeads: number;
    activePipeline: number;
    visited: number;
    interested: number;
    converted: number;
    conversionRate: number;
  };
  horizonLabel: string;
  isLoadedPageOnly?: boolean;
}

export function ManagerMembersEnquiriesKpis({ stats, horizonLabel, isLoadedPageOnly = false }: ManagerMembersEnquiriesKpisProps) {
  const pageSuffix = isLoadedPageOnly ? ' (loaded page)' : '';
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 w-full max-w-full min-w-0">
      {/* KPI 1: Total Enquiries */}
      <div className="menq-kpi-indigo group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-primary hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-32 h-16 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" className="text-primary-text" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">Total Leads</span>
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text border border-primary flex items-center justify-center shadow-sm shrink-0 motion-safe:transition-transform group-hover:scale-110">
              <Users size={18} />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary-text font-sans">{stats.total}</div>
              <span className="text-xs sm:text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-primary-subtle text-primary-text border border-primary whitespace-nowrap">
                {horizonLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-text-secondary truncate">
              All prospect leads{pageSuffix}
            </p>
          </div>
        </div>
      </div>

      {/* KPI 2: New Prospects */}
      <div className="menq-kpi-sky group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-info hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-32 h-16 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" className="text-info" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">New Leads</span>
            <div className="w-10 h-10 rounded-xl bg-info-bg text-info border border-info flex items-center justify-center shadow-sm shrink-0 motion-safe:transition-transform group-hover:scale-110">
              <UserPlus size={18} />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary-text font-sans">{stats.newLeads}</div>
              <span className="text-xs sm:text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-info-bg text-info border border-info whitespace-nowrap">
                {horizonLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-text-secondary truncate">Awaiting initial follow-up{pageSuffix}</p>
          </div>
        </div>
      </div>

      {/* KPI 3: Active Pipeline (Visited + Interested) */}
      <div className="menq-kpi-amber group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-32 h-16 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q30,14 60,25 T110,10 T150,18" fill="none" stroke="currentColor" className="text-warning" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">In Pipeline</span>
            <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning border border-warning flex items-center justify-center shadow-sm shrink-0 motion-safe:transition-transform group-hover:scale-110">
              <GitBranch size={18} />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary-text font-sans">{stats.activePipeline}</div>
              <span className="text-xs sm:text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-warning-bg text-warning border border-warning whitespace-nowrap">
                {horizonLabel}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-text-secondary truncate">
              {stats.visited} visited · {stats.interested} interested{pageSuffix}
            </p>
          </div>
        </div>
      </div>

      {/* KPI 4: Admissions Converted */}
      <div className="menq-kpi-emerald group relative overflow-hidden rounded-2xl border p-4 sm:p-5 shadow-lg motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="absolute bottom-0 right-0 w-32 h-16 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" className="text-success" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider truncate">Admitted / Won</span>
            <div className="w-10 h-10 rounded-xl bg-success-bg text-success border border-success flex items-center justify-center shadow-sm shrink-0 motion-safe:transition-transform group-hover:scale-110">
              <GraduationCap size={18} />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary-text font-sans">{stats.converted}</div>
              <span className="text-xs sm:text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-success-bg text-success border border-success whitespace-nowrap">
                {stats.conversionRate}% Rate
              </span>
            </div>
            <p className="mt-1.5 text-xs text-text-secondary truncate">
              Converted to library memberships{pageSuffix}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
