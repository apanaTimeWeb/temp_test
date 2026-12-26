'use client';
// RESPONSIBILITY: Render the mini seat matrix visual grid and navigate to filtered member directory on click.

import { ManagerDashboardOverviewEmptyState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewEmptyState';
import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { SEAT_CLASS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/constants/ManagerDashboardOverviewConstants';
import type { ManagerDashboardOverviewSeatMatrixProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { displayValue } from '@/lib/display_value';
import { Armchair, ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export function ManagerDashboardOverviewSeatMatrix({
  seatData,
  timeRangeLabel,
}: ManagerDashboardOverviewSeatMatrixProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const router = useRouter();

  if (!seatData || seatData.length === 0) {
    return (
      <ManagerDashboardOverviewEmptyState
        className="rounded-xl border border-border bg-card p-6 text-body text-text-secondary shadow-card"
        testId="manager-dashboard-seat-matrix-empty"
      >
        {tManagerUi('no_seat_data_available')}
      </ManagerDashboardOverviewEmptyState>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-surface-highlight border border-border text-primary-text flex items-center justify-center font-bold">
              <Armchair size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-section-title font-bold text-text-primary">
                  {tManagerUi('mini_seat_matrix_today_apos_s_shifts')}
                </h2>
                {timeRangeLabel && (
                  <span className="text-badge font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-surface-highlight text-primary-text border border-border">
                    {timeRangeLabel}
                  </span>
                )}
              </div>
              <p className="text-caption text-text-secondary">{tManagerUi('seat_matrix_subtitle')}</p>
            </div>
          </div>

          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.SEATS_MATRIX}
            className="inline-flex items-center gap-1 text-caption font-semibold text-primary-text hover:underline group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
          >
            <span>{tManagerUi('full_matrix')}</span>
            <ArrowUpRight size={18} strokeWidth={2} className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-3 text-badge text-text-secondary">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-success-bg border border-success" aria-hidden="true" />{tManagerUi('available')}</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-danger-bg border border-danger" aria-hidden="true" />{tManagerUi('occupied')}</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-warning-bg border border-warning" aria-hidden="true" />{tManagerUi('expiring_soon')}</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-info-bg border border-dashed border-info" aria-hidden="true" />{tManagerUi('seat_status_maintenance')}</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-danger-bg border border-dashed border-danger" aria-hidden="true" />{tManagerUi('seat_status_broken')}</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {seatData.map((seat) => {
            const statusLabel =
              seat.status === 'maintenance'
                ? tManagerUi('seat_status_maintenance')
                : seat.status === 'broken'
                  ? tManagerUi('seat_status_broken')
                  : seat.status === 'expiring'
                    ? tManagerUi('expiring_soon')
                    : seat.status === 'occupied'
                      ? tManagerUi('occupied')
                      : tManagerUi('available');
            return (
              <button
                key={seat.id}
                type="button"
                aria-label={`${tManagerUi('open_students_filtered_by_seat_named', { seat: seat.id })} (${statusLabel})`}
                title={`${seat.id} — ${statusLabel}`}
                className={`h-16 w-full rounded-lg flex flex-col items-center justify-center gap-1 motion-safe:transition-all motion-safe:duration-base cursor-pointer border-2 motion-safe:hover:scale-105 shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${SEAT_CLASS[seat.status] || 'bg-card text-text-secondary border-border'}`}
                onClick={() =>
                  router.push(
                    `${MANAGER_DASHBOARD_OVERVIEW_ROUTES.STUDENTS}?seat=${encodeURIComponent(seat.id)}`,
                  )
                }
              >
                <span className="text-caption font-bold">{displayValue(seat.id)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
