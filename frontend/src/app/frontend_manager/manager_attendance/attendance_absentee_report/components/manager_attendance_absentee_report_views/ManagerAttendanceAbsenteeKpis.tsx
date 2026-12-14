'use client';

import { AlertTriangle, Clock, FileCheck, ShieldCheck, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceAbsenteeKpisProps {
  totalFiltered: number;
  threshold: string;
  criticalCount: number;
  moderateCount: number;
  onLeaveCount: number;
  notifiedCount: number;
}

export function ManagerAttendanceAbsenteeKpis({
  totalFiltered,
  threshold,
  criticalCount,
  moderateCount,
  onLeaveCount,
  notifiedCount,
}: ManagerAttendanceAbsenteeKpisProps) {
  const tManagerUi = useTranslations('manager.manager_absentee_report.ui');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <div className="mgr-absentee-surface--indigo group relative overflow-hidden rounded-2xl border border-primary p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-primary hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="text-primary-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              {tManagerUi('total_absentees')}
            </span>
            <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary-text border border-primary flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <Users size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-mono">
              {totalFiltered}
            </div>
            <p className="mt-1 text-xs text-text-secondary">
              Above {threshold === 'all' ? '0' : threshold} days absence
            </p>
          </div>
        </div>
      </div>

      <div className="mgr-absentee-surface--rose group relative overflow-hidden rounded-2xl border border-danger p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-danger hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="text-danger-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-danger-text uppercase tracking-wider">
              Critical Risk (7+ D)
            </span>
            <div className="w-10 h-10 rounded-xl bg-danger-bg text-danger-text border border-danger flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-danger-text font-mono">
              {criticalCount}
            </div>
            <p className="mt-1 text-xs text-text-secondary">Unexcused dropout & seat loss risk</p>
          </div>
        </div>
      </div>

      <div className="mgr-absentee-surface--amber group relative overflow-hidden rounded-2xl border border-warning p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="text-warning-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-warning-text uppercase tracking-wider">
              Moderate (3-6 D)
            </span>
            <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <Clock size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-warning-text font-mono">
              {moderateCount}
            </div>
            <p className="mt-1 text-xs text-text-secondary">Active attendance monitoring</p>
          </div>
        </div>
      </div>

      <div className="mgr-absentee-surface--sky group relative overflow-hidden rounded-2xl border border-info p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-info hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="text-info-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-info-text uppercase tracking-wider">
              On Leave / Excused
            </span>
            <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text border border-info flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <FileCheck size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-info-text font-mono">
              {onLeaveCount}
            </div>
            <p className="mt-1 text-xs text-text-secondary">Approved leave (seats protected)</p>
          </div>
        </div>
      </div>

      <div className="mgr-absentee-surface--emerald group relative overflow-hidden rounded-2xl border border-success p-5 shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success hover:shadow-xl cursor-default select-none flex flex-col justify-between">
        <svg aria-hidden="true" className="text-success-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-success-text uppercase tracking-wider">
              {tManagerUi('parents_notified')}
            </span>
            <div className="w-10 h-10 rounded-xl bg-success-bg text-success-text border border-success flex items-center justify-center motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <ShieldCheck size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-success-text font-mono">
              {notifiedCount}
            </div>
            <p className="mt-1 text-xs text-text-secondary">Of {totalFiltered} total filtered absentees</p>
          </div>
        </div>
      </div>
    </div>
  );
}
