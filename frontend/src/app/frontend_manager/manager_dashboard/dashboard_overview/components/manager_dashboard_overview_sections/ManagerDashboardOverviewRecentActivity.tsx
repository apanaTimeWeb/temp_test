'use client';
// RESPONSIBILITY: Render the dashboard overview recent admissions and enquiries cards with PII phone masking.
import { ManagerDashboardOverviewEmptyState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewEmptyState';
import type { ManagerDashboardOverviewRecentActivityProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { createManagerDashboardRecentEnquiryKeys } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewRecentEnquiryKeys';
import { maskManagerDashboardPhone } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewUtilities';
import { displayValue } from '@/lib/display_value';
import { ArrowUpRight, Phone, PhoneCall, UserCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export function ManagerDashboardOverviewRecentActivity({
  admissions,
  enquiries,
  studentsHref,
  enquiriesHref,
  timeRangeLabel,
}: ManagerDashboardOverviewRecentActivityProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const enquiryKeys = createManagerDashboardRecentEnquiryKeys(enquiries);
  const activeScopeBadge = timeRangeLabel || tManagerUi('period_today');

  const localizeShift = (value: string) => {
    const keys: Record<string, string> = {
      Morning: 'recent_shift_morning',
      Afternoon: 'recent_shift_afternoon',
      Evening: 'recent_shift_evening',
      Night: 'recent_shift_night',
      'Full Day': 'recent_shift_full_day',
    };
    return keys[value] ? tManagerUi(keys[value]) : value;
  };

  const getShiftBadge = (shift: string) => {
    switch (shift) {
      case 'Morning':
        return 'bg-warning-bg text-warning-text border-border';
      case 'Afternoon':
        return 'bg-warning-bg text-warning-text border-border';
      case 'Evening':
        return 'bg-info-bg text-info-text border-border';
      case 'Night':
        return 'bg-primary-subtle text-primary-text border-border';
      case 'Full Day':
        return 'bg-purple-bg text-purple-text border-border';
      default:
        return 'bg-card text-text-secondary border-border';
    }
  };

  const getMemberStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'ACTIVE':
        return 'bg-success-bg text-success-text border-border';
      case 'EXPIRED':
      case 'PENDING':
        return 'bg-warning-bg text-warning-text border-border';
      case 'SUSPENDED':
      case 'BLOCKED':
        return 'bg-danger-bg text-danger-text border-border';
      default:
        return 'bg-card text-text-secondary border-border';
    }
  };

  const localizeMemberStatus = (status: string) => {
    const normalized = status.toUpperCase();
    const keys: Record<string, string> = {
      ACTIVE: 'recent_member_status_active',
      EXPIRED: 'recent_member_status_expired',
      SUSPENDED: 'recent_member_status_suspended',
      BLOCKED: 'recent_member_status_blocked',
      PENDING: 'recent_member_status_pending',
      INACTIVE: 'recent_member_status_inactive',
    };
    return keys[normalized] ? tManagerUi(keys[normalized]) : status;
  };

  const localizeStatus = (value: string) => {
    const keys: Record<string, string> = {
      New: 'recent_status_new',
      Visited: 'recent_status_visited',
      Interested: 'recent_status_interested',
      Converted: 'recent_status_converted',
      Lost: 'recent_status_lost',
    };
    return keys[value] ? tManagerUi(keys[value]) : value;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'New':
        return 'bg-info-bg text-info-text border-border';
      case 'Interested':
        return 'bg-warning-bg text-warning-text border-border';
      case 'Visited':
      case 'Converted':
        return 'bg-success-bg text-success-text border-border';
      case 'Lost':
        return 'bg-danger-bg text-danger-text border-border';
      default:
        return 'bg-card text-text-secondary border-border';
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label={tManagerUi('recent_activity')}>
      {/* Recent Admissions Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-warning-bg border border-border text-warning-text flex items-center justify-center font-bold">
                <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-text-primary">
                    {tManagerUi('recent_new_admissions')}
                  </h2>
                  <span className="text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-surface-highlight text-primary-text border border-border">
                    [{activeScopeBadge}]
                  </span>
                </div>
                <p className="text-xs text-text-secondary">{tManagerUi('recent_admissions_subtitle', { scope: activeScopeBadge })}</p>
              </div>
            </div>

            <Link
              href={studentsHref}
              className="inline-flex items-center gap-1 min-h-11 px-2 text-xs font-semibold text-primary-text hover:underline group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <span>{tManagerUi('view_all')}</span>
              <ArrowUpRight size={14} strokeWidth={2} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-safe:transition-transform" aria-hidden="true" />
            </Link>
          </div>

          {admissions.length === 0 ? (
            <ManagerDashboardOverviewEmptyState
              className="mgr-dashboard-grid-panel p-6 text-sm text-text-secondary text-center"
              testId="manager-dashboard-recent-admissions-empty"
            >
              {tManagerUi('no_recent_admissions_available')}
            </ManagerDashboardOverviewEmptyState>
          ) : (
            <div className="w-full mgr-table-wrapper overflow-x-auto">
              <table className="mgr-activity-table mgr-table w-full min-w-80 table-fixed text-start text-xs">
                <thead className="whitespace-nowrap">
                  <tr className="border-b border-border text-text-secondary uppercase text-xs font-semibold tracking-wider">
                    <th scope="col" className="w-5/12 pb-2.5">{tManagerUi('name')}</th>
                    <th scope="col" className="w-4/12 pb-2.5">{tManagerUi('smart_id')}</th>
                    <th scope="col" className="w-3/12 pb-2.5 text-end">{tManagerUi('shift')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {admissions.map((row, index) => (
                    <tr key={`${row.smartId}-${index}`} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="w-5/12 py-3 font-semibold text-text-primary">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-warning-bg text-warning-text font-bold text-xs flex items-center justify-center shrink-0">
                            {row.name.charAt(0)}
                          </div>
                          <span className="truncate">{row.name}</span>
                          {row.status && (
                            <span
                              data-testid="manager-dashboard-recent-admission-status"
                              className={`inline-flex shrink-0 px-1.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide border ${getMemberStatusBadge(row.status)}`}
                            >
                              {localizeMemberStatus(row.status)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="w-4/12 py-3">
                        <span className="mgr-table-id font-mono text-xs font-semibold px-2 py-0.5 rounded bg-surface-highlight text-text-primary">
                          {displayValue(row.smartId)}
                        </span>
                      </td>
                      <td className="w-3/12 py-3 text-end">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${getShiftBadge(row.shift)}`}>
                          {displayValue(localizeShift(row.shift))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent Enquiries Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-info-bg border border-border text-info-text flex items-center justify-center font-bold">
                <PhoneCall size={18} strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-text-primary">
                    {tManagerUi('recent_enquiries')}
                  </h2>
                  <span className="text-xs font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-surface-highlight text-primary-text border border-border">
                    [{activeScopeBadge}]
                  </span>
                </div>
                <p className="text-xs text-text-secondary">{tManagerUi('recent_enquiries_subtitle', { scope: activeScopeBadge })}</p>
              </div>
            </div>

            <Link
              href={enquiriesHref}
              className="inline-flex items-center gap-1 min-h-11 px-2 text-xs font-semibold text-primary-text hover:underline group rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <span>{tManagerUi('view_all')}</span>
              <ArrowUpRight size={14} strokeWidth={2} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-safe:transition-transform" aria-hidden="true" />
            </Link>
          </div>

          {enquiries.length === 0 ? (
            <ManagerDashboardOverviewEmptyState
              className="mgr-dashboard-grid-panel p-6 text-sm text-text-secondary text-center"
              testId="manager-dashboard-recent-enquiries-empty"
            >
              {tManagerUi('no_recent_enquiries_available')}
            </ManagerDashboardOverviewEmptyState>
          ) : (
            <div className="w-full mgr-table-wrapper overflow-x-auto">
              <table className="mgr-activity-table mgr-table w-full min-w-80 table-fixed text-start text-xs">
                <thead className="whitespace-nowrap">
                  <tr className="border-b border-border text-text-secondary uppercase text-xs font-semibold tracking-wider">
                    <th scope="col" className="w-5/12 pb-2.5">{tManagerUi('name')}</th>
                    <th scope="col" className="w-4/12 pb-2.5">{tManagerUi('phone')}</th>
                    <th scope="col" className="w-3/12 pb-2.5 text-end">{tManagerUi('status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {enquiries.map((row, index) => (
                    <tr key={enquiryKeys[index]} className="hover:bg-surface-hover motion-safe:transition-colors">
                      <td className="w-5/12 py-3 truncate font-semibold text-text-primary">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-info-bg text-info-text font-bold text-xs flex items-center justify-center shrink-0">
                            {row.name.charAt(0)}
                          </div>
                          <span className="truncate">{row.name}</span>
                        </div>
                      </td>
                      <td className="w-4/12 py-3 font-mono text-xs text-text-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Phone size={14} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                          {maskManagerDashboardPhone(row.phone)}
                        </span>
                      </td>
                      <td className="w-3/12 py-3 text-end">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(row.status)}`}>
                          {localizeStatus(row.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
