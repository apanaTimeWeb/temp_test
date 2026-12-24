'use client';
// RESPONSIBILITY: Top-level interactive client surface for the Audit & Threats Superadmin module.
// FLOW: Route -> SuperadminSecurityThreatsPageClient -> useSuperadminSecurityThreats -> OperationsPanels

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  AlertTriangle,
  CheckCircle2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import SuperadminSecurityThreatsErrorFallback from '@/app/frontend_superadmin/superadmin_security/security_threats/components/SuperadminSecurityThreatsErrorFallback';
import SuperadminSecurityThreatsListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_threats/components/SuperadminSecurityThreatsListSkeleton';
import SuperadminSecurityThreatsOperationsPanels from '@/app/frontend_superadmin/superadmin_security/security_threats/components/SuperadminSecurityThreatsOperationsPanels';
import SuperadminSecurityThreatsSectionBoundary from '@/app/frontend_superadmin/superadmin_security/security_threats/components/SuperadminSecurityThreatsSectionBoundary';
import {
  SUPERADMIN_SECURITY_THREATS_ROUTES,
} from '@/app/frontend_superadmin/superadmin_security/security_threats/config/superadmin_security_threats.url_config';
import { useSuperadminSecurityThreats } from '@/app/frontend_superadmin/superadmin_security/security_threats/hooks/useSuperadminSecurityThreats';

export default function SuperadminSecurityThreatsPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const activeTab = 'Audit & Threats';

  const {
    securityRows,
    loading,
    errorMessage,
    banner,
    dismissBanner,
    isSubmitting,
    mitigatingId,
    page,
    limit,
    total,
    totalPages,
    counts,
    searchQuery,
    severityFilter,
    statusFilter,
    setPage,
    handleSearchChange,
    handleSeverityFilterChange,
    handleStatusFilterChange,
    handlePageSizeChange,
    handleResetFilters,
    handleReportThreat,
    handleMitigateThreat,
    handleExportLogs,
    refetch,
  } = useSuperadminSecurityThreats();

  if (loading && securityRows.length === 0) {
    return <SuperadminSecurityThreatsListSkeleton />;
  }

  if (errorMessage && securityRows.length === 0) {
    return (
      <SuperadminSecurityThreatsErrorFallback
        error={new Error('THREATS_LOAD_ERROR')}
        reset={() => {
          void refetch();
        }}
      />
    );
  }

  return (
    <section aria-label={tCopy('COPY.ACTIVE_TAB_SETTINGS_ARIA_LABEL', { tab: activeTab })} className="space-y-6">
      <header className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-danger bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-text">
              <ShieldAlert size={14} aria-hidden="true" />
              <span>{tCopy('COPY.CRITICAL_ZONE_SUPERADMIN_ONLY')}</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-text-primary flex items-center gap-2.5">
              <Shield size={24} className="text-text-primary shrink-0" aria-hidden="true" />
              <span>{tCopy('COPY.SECURITY_CENTER')} — {tCopy('COPY.TAB_AUDIT_THREATS')}</span>
            </h1>
            <p className="text-sm text-text-secondary">
              {tCopy('COPY.MONITOR_REAL_TIME_LOGINS_ACROSS_THE_ENTIRE_LIBRARY_OS_PLATFORM')}
            </p>
          </div>

          <nav aria-label={tCopy('COPY.SECURITY_CENTER_SECTIONS')} className="flex flex-wrap gap-2">
            <Link
              href={SUPERADMIN_SECURITY_THREATS_ROUTES.NAVIGATION.security_login_security}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            >
              {tCopy('COPY.TAB_LOGIN_SECURITY')}
            </Link>
            <Link
              href={SUPERADMIN_SECURITY_THREATS_ROUTES.NAVIGATION.security_ip_firewall}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            >
              {tCopy('COPY.TAB_IP_FIREWALL')}
            </Link>
            <Link
              href={SUPERADMIN_SECURITY_THREATS_ROUTES.NAVIGATION.security_active_sessions}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            >
              {tCopy('COPY.TAB_ACTIVE_SESSIONS')}
            </Link>
          </nav>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-medium text-text-secondary">Open Flagged Incidents</p>
            <p className="mt-1.5 text-2xl font-bold text-danger-text tabular-nums">{counts.openCount}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-medium text-text-secondary">High &amp; Critical Detections</p>
            <p className="mt-1.5 text-2xl font-bold text-text-primary tabular-nums">{counts.criticalCount}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-medium text-text-secondary">Mitigated Incidents</p>
            <p className="mt-1.5 text-2xl font-bold text-text-primary flex items-center gap-1.5 tabular-nums">
              <ShieldCheck size={18} aria-hidden="true" />
              <span>{counts.mitigatedCount}</span>
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-medium text-text-secondary">Total Audited Threats</p>
            <p className="mt-1.5 text-2xl font-bold text-text-primary">{counts.total}</p>
          </div>
        </div>
      </header>

      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={
            banner.type === 'error'
              ? 'flex items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text'
              : 'flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm text-text-primary'
          }
        >
          <div className="flex items-center gap-2">
            {banner.type === 'error' ? (
              <AlertTriangle size={16} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={16} aria-hidden="true" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss notification"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1 hover:bg-surface-hover cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text"
        >
          {tCopy('COPY.THREATS_LOAD_ERROR')}
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-sm">
        <SuperadminSecurityThreatsSectionBoundary title="Threat detections panel could not be displayed.">
          <SuperadminSecurityThreatsOperationsPanels
            failedLogins={securityRows}
            total={total}
            page={page}
            limit={limit}
            totalPages={totalPages}
            searchQuery={searchQuery}
            severityFilter={severityFilter}
            statusFilter={statusFilter}
            onSearchChange={handleSearchChange}
            onSeverityFilterChange={handleSeverityFilterChange}
            onStatusFilterChange={handleStatusFilterChange}
            onPageChange={setPage}
            onPageSizeChange={handlePageSizeChange}
            onResetFilters={handleResetFilters}
            handleExportLogs={handleExportLogs}
            onRefresh={refetch}
            onReportThreat={handleReportThreat}
            onMitigateThreat={handleMitigateThreat}
            isSubmitting={isSubmitting}
            mitigatingId={mitigatingId}
          />
        </SuperadminSecurityThreatsSectionBoundary>
      </div>
    </section>
  );
}
