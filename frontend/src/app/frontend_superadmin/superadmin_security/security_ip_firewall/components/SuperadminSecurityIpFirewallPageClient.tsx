'use client';

/** Responsibility: renders the superadmin_security IP Firewall route UI; delegates data & mutations to useSuperadminSecurityIpFirewall. */
import { useState } from 'react';
import { AlertCircle, Globe, Flame, Ban, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SuperadminSecurityIpFirewallEmptyState from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/components/SuperadminSecurityIpFirewallEmptyState';
import SuperadminSecurityIpFirewallListSkeleton from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/components/SuperadminSecurityIpFirewallListSkeleton';
import SuperadminSecurityIpFirewallOperationsPanels from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/components/SuperadminSecurityIpFirewallOperationsPanels';
import { useSuperadminSecurityIpFirewall } from '@/app/frontend_superadmin/superadmin_security/security_ip_firewall/hooks/useSuperadminSecurityIpFirewall';

export default function SuperadminSecurityIpFirewallPageClient() {
  const tCopy = useTranslations('SUPERADMIN_SECURITY');
  const [activeTab] = useState('IP Firewall');
  const {
    ipRules,
    loading,
    errorMessage,
    newIp,
    setNewIp,
    blockedCount,
    allowedCount,
    handleAddIp,
    handleForceLogout,
    handleExportLogs,
    showToast,
  } = useSuperadminSecurityIpFirewall();

  if (loading && ipRules.length === 0) {
    return <SuperadminSecurityIpFirewallListSkeleton />;
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-6 pb-12">
      {errorMessage && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger-bg p-4 text-sm text-danger-text"
          role="alert"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 leading-relaxed">{errorMessage}</p>
        </div>
      )}

      {!errorMessage && ipRules.length === 0 && <SuperadminSecurityIpFirewallEmptyState filtered />}

      {/* Notice Callout */}
      <div
        className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-bg p-4 text-sm text-warning-text"
        role="status"
      >
        <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 leading-relaxed">
          {tCopy(
            'COPY.SECURITY_POLICIES_SESSIONS_API_KEY_PREFIXES_FIREWALL_RULES_AND_THREAT_ROWS_ARE_SAMPLE_PREVIEW_DATA_THIS_SCREEN_DOES_NOT_ENFORCE_POLICIES_OR_TERMINATE_SESSIONS_WITHOUT_VERIFIED_HOST_SECURITY_API_CONTRACTS',
          )}
        </p>
      </div>

      {/* Hero Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-danger/30 bg-danger-bg text-danger-text">
                <Flame size={24} aria-hidden="true" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
                IP Firewall &amp; Network Rules
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger-bg px-3 py-1 text-xs font-semibold text-danger-text">
                <span className="h-1.5 w-1.5 rounded-full bg-danger motion-safe:animate-pulse" />
                Firewall Filtering Active
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">
              Network perimeter filtering, CIDR whitelisting, and automated brute-force IP quarantine across global reverse proxies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger-bg px-3.5 py-2 text-xs font-bold text-danger-text">
              <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
              <span>{tCopy('COPY.CRITICAL_ZONE_SUPERADMIN_ONLY')}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-primary-subtle px-3.5 py-2 text-xs font-bold text-primary-text">
              <Globe size={15} className="shrink-0" aria-hidden="true" />
              <span>{ipRules.length} IP Rules Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total IP Rules</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-purple-bg text-purple-text">
              <Globe size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-purple-text tabular-nums">{ipRules.length}</div>
          <div className="text-xs text-text-secondary mt-1">Configured subnets &amp; CIDRs</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Blocked CIDRs</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-danger/30 bg-danger-bg text-danger-text">
              <Ban size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-danger-text tabular-nums">{blockedCount}</div>
          <div className="text-xs text-text-secondary mt-1">Zero-tolerance ingress drop</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Allowed Networks</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-success/30 bg-success-bg text-success-text">
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-success-text tabular-nums">{allowedCount}</div>
          <div className="text-xs text-text-secondary mt-1">Trusted HQ &amp; branch gateways</div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card hover:border-border-focus motion-safe:transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Edge Filtering</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-warning/30 bg-warning-bg text-warning-text">
              <Flame size={18} />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-warning-text tabular-nums">Enforcing</div>
          <div className="text-xs text-text-secondary mt-1">Edge firewall sync verified</div>
        </div>
      </div>

      {/* Content */}
      <div
        className="rounded-2xl border border-border bg-card shadow-card overflow-hidden min-h-[420px] flex flex-col"
        aria-label="IP Firewall Settings"
        tabIndex={0}
      >
        <SuperadminSecurityIpFirewallOperationsPanels
          activeTab={activeTab}
          newIp={newIp}
          setNewIp={setNewIp}
          ipRules={ipRules}
          sessions={[]}
          failedLogins={[]}
          handleAddIp={handleAddIp}
          handleForceLogout={handleForceLogout}
          handleExportLogs={handleExportLogs}
          showToast={showToast}
        />
      </div>
    </div>
  );
}
