'use client';

// RESPONSIBILITY: Render aggregate monthly attendance KPI summary cards.

interface ManagerAttendanceMonthlyHistoryKpisProps {
  totalEnrolled: number;
  avgAttendance: number;
  highAttendanceCount: number;
  lowAttendanceCount: number;
  totalHoursLogged: number;
}

export function ManagerAttendanceMonthlyHistoryKpis({
  totalEnrolled,
  avgAttendance,
  highAttendanceCount,
  lowAttendanceCount,
  totalHoursLogged,
}: ManagerAttendanceMonthlyHistoryKpisProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5">
      <div className="mgr-att-surface--indigo group relative overflow-hidden p-4 rounded-2xl border border-primary shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-primary hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-primary-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-text-secondary">
            Enrolled In Scope
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-mono">{totalEnrolled}</div>
          <p className="text-micro text-text-secondary mt-0.5">Active members</p>
        </div>
      </div>

      <div className="mgr-att-surface--emerald group relative overflow-hidden p-4 rounded-2xl border border-success shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-success hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-success-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,34 Q25,18 55,20 T105,8 T150,14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-success-text">
            Avg Monthly Rate
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-success-text font-mono">{avgAttendance}%</div>
          <p className="text-micro text-success-text mt-0.5">Average turnstile score</p>
        </div>
      </div>

      <div className="mgr-att-surface--sky group relative overflow-hidden p-4 rounded-2xl border border-info shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-info hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-info-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-info-text">
            High Consistent (&ge;90%)
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-info-text font-mono">
            {highAttendanceCount}
          </div>
          <p className="text-micro text-info-text mt-0.5">Gold tier consistency</p>
        </div>
      </div>

      <div className="mgr-att-surface--rose group relative overflow-hidden p-4 rounded-2xl border border-danger shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-danger hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-danger-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,30 Q20,10 45,22 T90,12 T130,18 T150,8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-danger-text">
            Dropout Risk (&lt;75%)
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-danger-text font-mono">
            {lowAttendanceCount}
          </div>
          <p className="text-micro text-danger-text mt-0.5">Requires manager review</p>
        </div>
      </div>

      <div className="mgr-att-surface--amber group relative overflow-hidden col-span-2 sm:col-span-1 p-4 rounded-2xl border border-warning shadow-lg shadow-sm motion-safe:transition-all motion-safe:duration-slow hover:scale-[1.01] hover:border-warning hover:shadow-xl flex flex-col justify-between">
        <svg aria-hidden="true" className="text-warning-text absolute bottom-0 right-0 w-24 h-12 opacity-15 group-hover:opacity-30 motion-safe:transition-opacity pointer-events-none" viewBox="0 0 150 45">
          <path d="M0,32 Q25,12 50,26 T95,15 T135,24 T150,6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <div className="relative z-10">
          <span className="text-micro font-semibold uppercase tracking-wider text-warning-text">
            Study Hours Logged
          </span>
          <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-warning-text font-mono">{totalHoursLogged}h</div>
          <p className="text-micro text-warning-text mt-0.5">Total hours in hall</p>
        </div>
      </div>
    </div>
  );
}
