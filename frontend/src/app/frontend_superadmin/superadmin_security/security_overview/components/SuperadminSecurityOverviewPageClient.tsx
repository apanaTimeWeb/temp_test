'use client';

/** Responsibility: Security center landing overview orchestrator assembling compliance, metrics, tenant isolation, governance safeguards, and threat logs. */
import { Activity, AlertCircle, Globe, Radar, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SuperadminSecurityOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewListSkeleton';
import {
  SuperadminSecurityOverviewMetricsGrid,
  type SecurityMetricItem,
} from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewMetricsGrid';
import { SuperadminSecurityOverviewComplianceCard } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewComplianceCard';
import { SuperadminSecurityOverviewTenantIsolationCard } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewTenantIsolationCard';
import { SuperadminSecurityOverviewGovernanceCard } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewGovernanceCard';
import { SuperadminSecurityOverviewThreatEventsTable } from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewThreatEventsTable';
import SuperadminSecurityOverviewSectionBoundary from '@/app/frontend_superadmin/superadmin_security/security_overview/components/SuperadminSecurityOverviewSectionBoundary';
import { useSuperadminSecurityOverview } from '@/app/frontend_superadmin/superadmin_security/security_overview/hooks/useSuperadminSecurityOverview';

export default function SuperadminSecurityOverviewPageClient() {
  const t = useTranslations('SUPERADMIN_SECURITY');
  const {
    loading,
    isRefreshing,
    errorMessage,
    remoteOverview,
    threatEvents,
    isScanning,
    threatSearch,
    debouncedThreatSearch,
    setThreatSearch,
    severityFilter,
    setSeverityFilter,
    page,
    setPage,
    pageSize,
    setPageSize,
    handleRunThreatScan,
    handleExportSecurityAudit,
    refetch,
  } = useSuperadminSecurityOverview();

  if (loading && !remoteOverview) {
    return <SuperadminSecurityOverviewListSkeleton />;
  }

  const metrics: SecurityMetricItem[] = [
    {
      id: 'failed-logins',
      label: t('COPY.FAILED_LOGIN_ATTEMPTS'),
      count: remoteOverview?.failedLoginsCount ?? 0,
      icon: ShieldAlert,
      theme: 'rose',
      bgGlow: 'bg-card',
      borderColor: 'border-border',
      iconBoxBg: 'bg-danger-bg border border-danger-border text-danger-text',
      barColor: 'bg-danger',
      badge: 'Critical Threshold',
      badgeClass: 'bg-danger-bg text-danger-text border-danger-border',
    },
    {
      id: 'active-sessions',
      label: t('COPY.ACTIVE_SESSION_COUNT'),
      count: remoteOverview?.activeSessionsCount ?? 0,
      icon: Activity,
      theme: 'emerald',
      bgGlow: 'bg-card',
      borderColor: 'border-border',
      iconBoxBg: 'bg-success-bg border border-success-border text-success-text',
      barColor: 'bg-success',
      badge: 'Live Monitored',
      badgeClass: 'bg-success-bg text-success-text border-success-border',
    },
    {
      id: 'compliance-score',
      label: 'Security & Compliance Score',
      count: remoteOverview?.securityScore ?? 0,
      icon: ShieldCheck,
      theme: 'sky',
      bgGlow: 'bg-card',
      borderColor: 'border-border',
      iconBoxBg: 'bg-info-bg border border-border text-info-text',
      barColor: 'bg-primary',
      badge: 'ISO 27001 Active',
      badgeClass: 'bg-info-bg text-info-text border-border',
    },
    {
      id: 'firewall-rules',
      label: t('COPY.IP_FIREWALL_RULE_COUNT'),
      count: remoteOverview?.blockedIpsCount ?? 0,
      icon: Globe,
      theme: 'purple',
      bgGlow: 'bg-card',
      borderColor: 'border-border',
      iconBoxBg: 'bg-purple-bg border border-border text-purple-text',
      barColor: 'bg-primary',
      badge: 'Enforcing',
      badgeClass: 'bg-purple-bg text-purple-text border-border',
    },
  ];

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {errorMessage && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger-border bg-danger-bg p-4 text-sm text-danger-text"
          role="alert"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 leading-relaxed">{t('COPY.SECURITY_OVERVIEW_LOAD_ERROR')}</p>
        </div>
      )}

      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
                <ShieldAlert size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                {t('COPY.SECURITY_CENTER')}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success-border bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
                <span className="h-1.5 w-1.5 rounded-full bg-success motion-safe:animate-pulse" />
                Security Engine Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl">
              {t('COPY.SECURITY_OVERVIEW_SUMMARY')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={refetch}
              disabled={isRefreshing}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={handleRunThreatScan}
              disabled={isScanning}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-all cursor-pointer motion-safe:active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
              data-testid="superadmin-security-overview-scan-threats"
            >
              <Radar size={14} className={isScanning ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{isScanning ? 'Scanning...' : 'Scan Threats'}</span>
            </button>
          </div>
        </div>
      </div>

      <SuperadminSecurityOverviewSectionBoundary title="Security metrics could not be displayed.">
        <SuperadminSecurityOverviewMetricsGrid metrics={metrics} />
      </SuperadminSecurityOverviewSectionBoundary>
      <SuperadminSecurityOverviewSectionBoundary title="Compliance controls could not be displayed.">
        <SuperadminSecurityOverviewComplianceCard />
      </SuperadminSecurityOverviewSectionBoundary>
      <SuperadminSecurityOverviewSectionBoundary title="Tenant isolation monitor could not be displayed.">
        <SuperadminSecurityOverviewTenantIsolationCard />
      </SuperadminSecurityOverviewSectionBoundary>
      <SuperadminSecurityOverviewSectionBoundary title="Governance safeguards could not be displayed.">
        <SuperadminSecurityOverviewGovernanceCard />
      </SuperadminSecurityOverviewSectionBoundary>

      <SuperadminSecurityOverviewSectionBoundary title="Threat events log could not be displayed.">
        <SuperadminSecurityOverviewThreatEventsTable
          events={threatEvents}
          threatSearch={threatSearch}
          searchQuery={debouncedThreatSearch}
          onSearchChange={setThreatSearch}
          severityFilter={severityFilter}
          onSeverityChange={setSeverityFilter}
          page={page}
          onPageChange={setPage}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          onExportCsv={handleExportSecurityAudit}
        />
      </SuperadminSecurityOverviewSectionBoundary>
    </div>
  );
}
