'use client';
/** Responsibility: Superadmin Libraries Overview Stats Cards; displays top-level multi-tenant facility counters with goal progress and trends. */
import { Building2, Store, Users, IndianRupee, TrendingUp, CheckCircle } from 'lucide-react';
import { SuperadminLibrariesFormatMajorPreviewCurrency } from '@/app/frontend_superadmin/superadmin_libraries/libraries_overview/utils/SuperadminLibrariesOverviewFormattingUtilities';

interface SuperadminLibrariesOverviewStatsCardsProps {
  totalCount: number;
  activeCount: number;
  totalStudents: number;
  totalRevenue: number;
  revenueDisplay?: string;
  locale: string;
}

export default function SuperadminLibrariesOverviewStatsCards({
  totalCount,
  activeCount,
  totalStudents,
  totalRevenue,
  revenueDisplay,
  locale,
}: SuperadminLibrariesOverviewStatsCardsProps) {
  const activePct = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;
  const safeActivePct = Math.max(0, Math.min(100, activePct));
  const avgStudents = totalCount > 0 ? Math.round(totalStudents / totalCount) : 0;
  const avgRevenue = totalCount > 0 ? Math.round(totalRevenue / totalCount) : 0;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6 mb-6" aria-label="Libraries Statistics">
      {/* Card 1: Total Registered Libraries */}
      <div className="sa-kpi-card group relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:border-border-focus">
        <div className="flex items-start justify-between relative z-10 gap-3">
          <p className="text-xs sm:text-sm font-semibold text-text-secondary uppercase tracking-wider">Total Libraries</p>
          <div className="p-2.5 rounded-xl border border-border bg-primary-subtle shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110">
            <Building2 size={20} className="text-primary-text" aria-hidden="true" />
          </div>
        </div>
        <div className="relative z-10 mt-3 sm:mt-4">
          <p className="sa-kpi-value text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-text-primary">{totalCount.toLocaleString()}</p>
          <div className="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-border shadow-xs">
              <TrendingUp size={12} className="text-success-text" />
              <span>{totalCount.toLocaleString()} Registered</span>
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-text-secondary mb-1"><span>Active Share</span><span>{activePct}%</span></div>
            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden" role="progressbar" aria-valuenow={safeActivePct} aria-valuemin={0} aria-valuemax={100} aria-label="Active share">
              <div className="h-full rounded-full bg-primary" style={{ width: `${safeActivePct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Card 2: Active Tenants */}
      <div className="sa-kpi-card group relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:border-border-focus">
        <div className="flex items-start justify-between relative z-10 gap-3">
          <p className="text-xs sm:text-sm font-semibold text-text-secondary uppercase tracking-wider">Active Tenants</p>
          <div className="p-2.5 rounded-xl border border-border bg-success-bg shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110">
            <Store size={20} className="text-success-text" aria-hidden="true" />
          </div>
        </div>
        <div className="relative z-10 mt-3 sm:mt-4">
          <p className="sa-kpi-value text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-text-primary">{activeCount.toLocaleString()}</p>
          <div className="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-border shadow-xs">
              <CheckCircle size={12} className="text-success-text" />
              <span>{Math.round((activeCount / Math.max(1, totalCount)) * 100)}% Operational</span>
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-text-secondary mb-1"><span>Active Ratio</span><span>{activePct}%</span></div>
            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden" role="progressbar" aria-valuenow={safeActivePct} aria-valuemin={0} aria-valuemax={100} aria-label="Active ratio">
              <div className="h-full rounded-full bg-success" style={{ width: `${safeActivePct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Enrolled Students */}
      <div className="sa-kpi-card group relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:border-border-focus">
        <div className="flex items-start justify-between relative z-10 gap-3">
          <p className="text-xs sm:text-sm font-semibold text-text-secondary uppercase tracking-wider">Enrolled Students</p>
          <div className="p-2.5 rounded-xl border border-border bg-info-bg shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110">
            <Users size={20} className="text-info-text" aria-hidden="true" />
          </div>
        </div>
        <div className="relative z-10 mt-3 sm:mt-4">
          <p className="sa-kpi-value text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-text-primary">{totalStudents.toLocaleString()}</p>
          <div className="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-border shadow-xs">
              <TrendingUp size={12} className="text-success-text" />
              <span>{avgStudents.toLocaleString()} avg / library</span>
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-text-secondary mb-1"><span>Active Libraries</span><span>{activeCount}/{totalCount}</span></div>
            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden" role="progressbar" aria-valuenow={safeActivePct} aria-valuemin={0} aria-valuemax={100} aria-label="Active share">
              <div className="h-full rounded-full bg-primary" style={{ width: `${safeActivePct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Card 4: Monthly MRR */}
      <div className="sa-kpi-card group relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] hover:border-border-focus">
        <div className="flex items-start justify-between relative z-10 gap-3">
          <p className="text-xs sm:text-sm font-semibold text-text-secondary uppercase tracking-wider">Monthly MRR</p>
          <div className="p-2.5 rounded-xl border border-border bg-warning-bg shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110">
            <IndianRupee size={20} className="text-warning-text" aria-hidden="true" />
          </div>
        </div>
        <div className="relative z-10 mt-3 sm:mt-4">
          <p className="sa-kpi-value text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-text-primary truncate">
            {revenueDisplay ?? SuperadminLibrariesFormatMajorPreviewCurrency(totalRevenue, 'INR', locale)}
          </p>
          <div className="mt-3.5 flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-border shadow-xs">
              <TrendingUp size={12} className="text-success-text" />
              <span>{SuperadminLibrariesFormatMajorPreviewCurrency(avgRevenue, 'INR', locale)} avg / lib</span>
            </span>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold text-text-secondary mb-1"><span>Active Share</span><span>{activePct}%</span></div>
            <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden" role="progressbar" aria-valuenow={safeActivePct} aria-valuemin={0} aria-valuemax={100} aria-label="Active share">
              <div className="h-full rounded-full bg-primary" style={{ width: `${safeActivePct}%` }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
