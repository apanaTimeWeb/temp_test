// components/SuperadminSecurityOverviewTenantIsolationCard.tsx
// RESPONSIBILITY: Display Tenant Isolation invariants and provide a live backend-backed Cross-Tenant Boundary Probe tool.
'use client';

import { AlertTriangle, CheckCircle2, Loader2, Play, ShieldAlert, ShieldCheck } from 'lucide-react';
import React, { useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { useSuperadminSecurityIsolationProbe } from '@/app/frontend_superadmin/superadmin_security/security_overview/hooks/useSuperadminSecurityIsolationProbe';

function formatProbeTime(ts: string): string {
  const parsed = parseISO(ts);
  return isValid(parsed) ? format(parsed, 'HH:mm:ss') : ts;
}

export const SuperadminSecurityOverviewTenantIsolationCard: React.FC = () => {
  const [probeEndpoint, setProbeEndpoint] = useState('/api/v1/tenant/members/export');
  const {
    libraries,
    isLoadingLibraries,
    librariesError,
    sourceTenant,
    setSourceTenant,
    targetTenant,
    setTargetTenant,
    runProbe,
    isProbing,
    probeError,
    probeResult,
  } = useSuperadminSecurityIsolationProbe();

  const sourceOption = libraries.find((l) => l.id === sourceTenant);
  const targetOption = libraries.find((l) => l.id === targetTenant);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger-text border border-danger">
            <ShieldAlert size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-text-primary flex flex-wrap items-center gap-2">
              <span>Tenant &amp; Branch Isolation Monitor</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-danger-bg text-danger-text border border-danger font-semibold">
                Zero Cross-Tenant Leakage Invariant
              </span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Strict backend enforcement on every API call via JWT claims, X-Tenant-ID headers, and Database Row-Level Security
            </p>
          </div>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-xl bg-success-bg text-success-text border border-success shrink-0 self-start sm:self-auto">
          Enforcement: 100% Active
        </span>
      </div>

      {/* Architecture summary banner */}
      <div className="rounded-xl border border-border bg-surface p-3.5 text-xs text-text-secondary space-y-1.5 leading-relaxed">
        <p className="font-semibold text-text-primary flex items-center gap-2">
          <ShieldCheck size={14} className="text-success-text" />
          Backend Authorization Law (Beyond Frontend UI Filters):
        </p>
        <p>
          Frontend filters are purely cosmetic UX controls. Every single HTTP request passes through backend tenant isolation middleware. Even if an attacker manually modifies client URLs or query parameters across registered library IDs, the backend immediately rejects cross-tenant requests with HTTP 403 Forbidden.
        </p>
      </div>

      {/* Interactive Cross-Tenant Boundary Probe Tool */}
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <Play size={13} className="text-purple-text" />
            Live Cross-Tenant Security Probe Verifier
          </span>
          <span className="text-xs text-text-secondary">Verify PostgreSQL perimeter isolation across active tenants</span>
        </div>

        {librariesError && (
          <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-2.5 text-xs text-danger-text">
            {librariesError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label htmlFor="isolation-source-tenant" className="block text-text-secondary mb-1 font-medium">Source Actor Session</label>
            <select
              id="isolation-source-tenant"
              name="sourceTenant"
              aria-label="Source Actor Session"
              value={sourceTenant}
              onChange={(e) => setSourceTenant(e.target.value)}
              disabled={isLoadingLibraries || libraries.length === 0}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-text-primary font-mono focus:outline-none focus:border-border-focus disabled:opacity-60"
            >
              {libraries.length === 0 ? (
                <option value="">{isLoadingLibraries ? 'Loading libraries...' : 'No registered libraries'}</option>
              ) : (
                libraries.map((lib) => (
                  <option key={lib.id} value={lib.id}>
                    {lib.name}{lib.code ? ` (${lib.code})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="isolation-target-tenant" className="block text-text-secondary mb-1 font-medium">Target Resource Attempted</label>
            <select
              id="isolation-target-tenant"
              name="targetTenant"
              aria-label="Target Resource Attempted"
              value={targetTenant}
              onChange={(e) => setTargetTenant(e.target.value)}
              disabled={isLoadingLibraries || libraries.length === 0}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-text-primary font-mono focus:outline-none focus:border-border-focus disabled:opacity-60"
            >
              {libraries.length === 0 ? (
                <option value="">{isLoadingLibraries ? 'Loading libraries...' : 'No registered libraries'}</option>
              ) : (
                libraries.map((lib) => (
                  <option key={lib.id} value={lib.id}>
                    {lib.name}{lib.code ? ` (${lib.code})` : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="isolation-probe-endpoint" className="block text-text-secondary mb-1 font-medium">Target API Endpoint</label>
            <select
              id="isolation-probe-endpoint"
              name="probeEndpoint"
              aria-label="Target API Endpoint"
              value={probeEndpoint}
              onChange={(e) => setProbeEndpoint(e.target.value)}
              className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-text-primary font-mono focus:outline-none focus:border-border-focus"
            >
              <option value="/api/v1/tenant/members/export">GET /api/v1/tenant/members/export</option>
              <option value="/api/v1/tenant/invoices">GET /api/v1/tenant/invoices</option>
              <option value="/api/v1/tenant/attendance/logs">GET /api/v1/tenant/attendance/logs</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs text-text-secondary">
            {sourceOption && targetOption
              ? `Tests whether ${sourceOption.name} can read ${targetOption.name} records`
              : 'Select source and target library tenants to verify backend boundary'}
          </span>
          <button
            type="button"
            onClick={() => runProbe(probeEndpoint)}
            disabled={isProbing || !sourceTenant || !targetTenant}
            className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm motion-safe:transition-all cursor-pointer min-w-40 motion-safe:active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isProbing && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
            <span>{isProbing ? 'Verifying Isolation...' : 'Verify Tenant Isolation'}</span>
          </button>
        </div>

        {probeError && (
          <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
            {probeError}
          </div>
        )}

        {probeResult && (
          <div
            className={`rounded-xl border p-3 text-xs space-y-1.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-150 ${
              probeResult.blocked
                ? 'border-success bg-success-bg text-success-text'
                : 'border-warning bg-warning-bg text-warning-text'
            }`}
          >
            <div className="flex items-center justify-between font-mono font-bold">
              <span className="flex items-center gap-1.5">
                {probeResult.blocked ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                {probeResult.code} ({probeResult.status})
              </span>
              <span className="text-xs text-text-secondary">{formatProbeTime(probeResult.timestamp)}</span>
            </div>
            <p className="text-xs leading-relaxed">{probeResult.message}</p>
          </div>
        )}
      </div>
    </section>
  );
};
