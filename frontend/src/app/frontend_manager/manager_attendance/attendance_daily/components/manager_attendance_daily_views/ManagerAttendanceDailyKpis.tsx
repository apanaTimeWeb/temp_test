'use client';

import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { AlertTriangle, Clock, UserCheck, Users, UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceDailyKpisProps {
  filtered: Student[];
  dateLabel: string;
  shift: string;
  shiftLabel: (value: string) => string;
  present: number;
  absent: number;
  late: number;
  marked: number;
}

export function ManagerAttendanceDailyKpis({
  filtered,
  dateLabel,
  shift,
  shiftLabel,
  present,
  absent,
  late,
  marked,
}: ManagerAttendanceDailyKpisProps) {
  const tManagerUi = useTranslations('manager.manager_attendance.ui');
  const overstayCount = filtered.filter((s) => s.isOverstay).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      <div className="mgr-att-surface--indigo group relative overflow-hidden p-5 rounded-2xl border border-primary shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-primary hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-primary-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2.5 rounded-xl border border-primary bg-primary-soft text-primary-text motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <Users size={18} />
            </div>
            <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border border-primary bg-primary-soft text-primary-text">
              Enrolled Roster
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {tManagerUi('total_students')}
            </p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-sans">{filtered.length}</h3>
            <p className="mt-1 text-xs text-text-secondary">
              {shiftLabel(shift)} shift · {dateLabel}
            </p>
          </div>
        </div>
      </div>

      <div className="mgr-att-surface--emerald group relative overflow-hidden p-5 rounded-2xl border border-success shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-success-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2.5 rounded-xl border border-success bg-success-bg text-success-text motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <UserCheck size={18} />
            </div>
            <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border border-success bg-success-bg text-success-text">
              Active Present
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {tManagerUi('present')}
            </p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-success-text tracking-tight font-sans">{present}</h3>
            <p className="mt-1 text-xs text-text-secondary">
              {filtered.length ? Math.round((present / filtered.length) * 100) : 0}% attendance rate
            </p>
          </div>
        </div>
      </div>

      <div className="mgr-att-surface--rose group relative overflow-hidden p-5 rounded-2xl border border-danger shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-danger hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-danger-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2.5 rounded-xl border border-danger bg-danger-bg text-danger-text motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <UserX size={18} />
            </div>
            <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border border-danger bg-danger-bg text-danger-text">
              Critical Absentees
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {tManagerUi('absent')}
            </p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-danger-text tracking-tight font-sans">{absent}</h3>
            <p className="mt-1 text-xs text-text-secondary">
              {filtered.filter((s) => s.consecutiveAbsent >= 3).length} {tManagerUi('need_alerts')}
            </p>
          </div>
        </div>
      </div>

      <div className="mgr-att-surface--amber group relative overflow-hidden p-5 rounded-2xl border border-warning shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-warning-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-3">
            <div className="p-2.5 rounded-xl border border-warning bg-warning-bg text-warning-text motion-safe:transition-transform group-hover:scale-110 shadow-xs">
              <Clock size={18} />
            </div>
            <span className="text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border border-warning bg-warning-bg text-warning-text">
              Delayed Check-in
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              {tManagerUi('late')}
            </p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-warning-text tracking-tight font-sans">{late}</h3>
            <p className="mt-1 text-xs text-text-secondary">
              {marked}/{filtered.length} {tManagerUi('marked')}
            </p>
          </div>
        </div>
      </div>

      <div className={`group relative overflow-hidden p-5 rounded-2xl border motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:shadow-xl flex flex-col justify-between ${
        overstayCount > 0
          ? 'mgr-att-surface--rose-alert border-danger shadow-lg shadow-sm hover:border-danger'
          : 'mgr-att-surface--purple border-primary shadow-lg shadow-sm hover:border-primary'
      }`}>
        <svg aria-hidden="true" className={`${overstayCount > 0 ? 'text-danger-text' : 'text-primary-text'} absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none`} viewBox="0 0 150 45">
          <path d="M0,32 Q30,14 60,25 T110,10 T150,18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-3">
            <div className={`p-2.5 rounded-xl border motion-safe:transition-transform group-hover:scale-110 shadow-xs ${
              overstayCount > 0
                ? 'border-danger bg-danger-bg text-danger-text'
                : 'border-primary bg-primary-soft text-primary-text'
            }`}>
              <AlertTriangle size={18} />
            </div>
            <span className={`text-micro font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${
              overstayCount > 0
                ? 'border-danger bg-danger-bg text-danger-text motion-safe:animate-pulse'
                : 'border-primary bg-primary-soft text-primary-text'
            }`}>
              Shift Overstay
            </span>
          </div>
          <div>
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
              Overstay Alerts
            </p>
            <h3 className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-sans ${overstayCount > 0 ? 'text-danger-text' : 'text-primary-text'}`}>
              {overstayCount}
            </h3>
            <p className="mt-1 text-xs text-text-secondary">
              {overstayCount > 0 ? 'Exceeding shift end window' : 'All shifts cleared'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
