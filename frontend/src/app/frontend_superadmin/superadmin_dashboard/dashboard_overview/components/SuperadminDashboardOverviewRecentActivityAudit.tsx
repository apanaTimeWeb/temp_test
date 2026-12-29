'use client';
/** Responsibility: Superadmin Dashboard Activity & Audit; monitors live platform logins (with role filter) and root SuperAdmin operations audit trail. */
import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  History,
  ArrowUpRight,
  UserCheck,
  Laptop,
  MapPin,
  Clock,
  KeyRound,
  ShieldAlert,
} from 'lucide-react';
import type {
  SuperadminDashboardAdminLoginRecord,
  SuperadminDashboardAuditRecord,
} from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

type LoginRoleFilter = 'ALL' | 'SUPERADMIN' | 'ADMIN' | 'MANAGER';

interface SuperadminDashboardOverviewRecentActivityAuditProps {
  adminLogins: SuperadminDashboardAdminLoginRecord[];
  superadminActivities: SuperadminDashboardAuditRecord[];
  roleFilter?: LoginRoleFilter;
  onRoleFilterChange?: (role: LoginRoleFilter) => void;
}

export default function SuperadminDashboardOverviewRecentActivityAudit({
  adminLogins,
  superadminActivities,
  roleFilter: controlledRoleFilter,
  onRoleFilterChange,
}: SuperadminDashboardOverviewRecentActivityAuditProps) {
  const [localRoleFilter, setLocalRoleFilter] = useState<LoginRoleFilter>('ALL');
  const roleFilter = controlledRoleFilter ?? localRoleFilter;
  const setRoleFilter = (next: LoginRoleFilter) => {
    if (onRoleFilterChange) onRoleFilterChange(next);
    else setLocalRoleFilter(next);
  };
  const visibleLogins = useMemo(
    () => (roleFilter === 'ALL' ? adminLogins : adminLogins.filter((l) => String(l.role ?? '').toUpperCase() === roleFilter)),
    [adminLogins, roleFilter],
  );
  const getLoginStatusBadge = (status: SuperadminDashboardAdminLoginRecord['status']) => {
    switch (status) {
      case 'mfa_verified':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-border">
            <KeyRound size={10} />
            MFA OK
          </span>
        );
      case 'success':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border">
            Success
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-border">
            <ShieldAlert size={10} />
            Blocked
          </span>
        );
    }
  };

  return (
    <section aria-label="Logins & SuperAdmin Audit Trail" className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
      {/* ─── Latest Admin Logins ─── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-info-bg border border-border text-info-text">
                <UserCheck size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Latest Platform Logins</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-info-bg text-info-text border border-border">
                    Live Stream
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Recent authentication attempts across all roles (incl. blocked)</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.SECURITY}
              className="text-xs font-semibold text-info-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>Security Log</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* Role filter pills */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter recent logins by role">
            {(['ALL', 'SUPERADMIN', 'ADMIN', 'MANAGER'] as const).map((role) => (
              <button
                key={role}
                type="button"
                aria-pressed={roleFilter === role}
                onClick={() => setRoleFilter(role)}
                className={`min-h-11 sm:min-h-8 px-2.5 py-1 rounded-lg text-xs font-semibold border motion-safe:transition-colors cursor-pointer ${
                  roleFilter === role
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-text-secondary border-border hover:bg-surface-hover'
                }`}
              >
                {role === 'ALL' ? 'All Roles' : role}
              </button>
            ))}
          </div>

          {/* List of admin logins */}
          <div className="mt-3 space-y-2.5">
            {visibleLogins.length === 0 ? (
              <div className="p-4 rounded-xl border border-border bg-surface text-center text-xs text-text-secondary">
                No recent login attempts recorded for selected role.
              </div>
            ) : visibleLogins.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border border-border bg-surface hover:bg-surface-hover hover:border-border-focus motion-safe:transition-all flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-text-primary">{item.adminName}</span>
                    {item.role ? (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-xs font-bold border border-border ${
                          item.role === 'SUPERADMIN'
                            ? 'bg-purple-bg text-purple-text'
                            : item.role === 'ADMIN'
                              ? 'bg-primary-subtle text-primary-text'
                              : item.role === 'MANAGER'
                                ? 'bg-info-bg text-info-text'
                                : 'bg-input text-text-secondary'
                        }`}
                      >
                        {item.role}
                      </span>
                    ) : null}
                    <span className="text-xs text-text-secondary">({item.libraryName})</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-text-secondary flex-wrap">
                    <span className="flex items-center gap-1 font-mono text-xs text-text-primary">
                      {item.ipAddress}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <MapPin size={10} className="text-text-secondary" />
                      {item.location}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Laptop size={10} className="text-text-secondary" />
                      {item.device}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  {getLoginStatusBadge(item.status)}
                  <span className="text-xs text-text-secondary flex items-center gap-0.5">
                    <Clock size={9} />
                    {item.timestamp}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>Live PostgreSQL security event stream</span>
          <Link href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.ACTIVE_SESSIONS} className="text-info-text hover:underline">
            Active Sessions ➔
          </Link>
        </div>
      </div>

      {/* ─── Recent SuperAdmin Activities (Audit Trail) ─── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary-subtle border border-border text-primary-text">
                <History size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 flex-wrap">
                  <span>Recent SuperAdmin Activities</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-border">
                    Audit Log
                  </span>
                </h3>
                <p className="text-xs text-text-secondary">Tamper-evident administrative root events</p>
              </div>
            </div>

            <Link
              href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.AUDIT_LOGS}
              className="text-xs font-semibold text-primary-text hover:opacity-80 flex items-center gap-1 motion-safe:transition-colors"
            >
              <span>Full Audit</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          {/* List of audit records */}
          <div className="mt-4 space-y-2.5">
            {superadminActivities.length === 0 ? (
              <div className="p-4 rounded-xl border border-border bg-surface text-center text-xs text-text-secondary">
                No recent SuperAdmin audit events recorded.
              </div>
            ) : superadminActivities.map((act) => (
              <div
                key={act.id}
                className="p-3 rounded-xl border border-border bg-surface hover:bg-surface-hover hover:border-border-focus motion-safe:transition-all flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-primary-text">{act.action}</span>
                    <span className="px-1.5 py-0.5 rounded-md text-xs font-semibold bg-primary-subtle text-primary-text border border-border">
                      {act.module}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary truncate">
                    {act.target}
                  </p>
                  <p className="text-xs text-text-secondary">
                    By <strong className="text-text-primary">{act.actor}</strong>
                    {act.ipAddress?.trim() ? ` • IP: ${act.ipAddress.trim()}` : ' • IP: —'}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <span className="text-xs font-medium text-text-secondary flex items-center gap-1 justify-end">
                    <Clock size={10} />
                    {act.timestamp}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          <span>Non-session governance &amp; config events from PostgreSQL</span>
          <Link href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.AUDIT_LOGS} className="text-primary-text hover:underline">
            Export Audit Trail →
          </Link>
        </div>
      </div>
    </section>
  );
}
