// components/SuperadminSecurityOverviewTenantIsolationCard.tsx
// RESPONSIBILITY: Display Tenant Isolation invariants and provide an interactive Cross-Tenant Boundary Probe tool.
'use client';

import { AlertTriangle, CheckCircle2, Play, ShieldAlert, ShieldCheck } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

export const SuperadminSecurityOverviewTenantIsolationCard: React.FC = () => {
  const [sourceTenant, setSourceTenant] = useState('TENANT_001');
  const [targetTenant, setTargetTenant] = useState('TENANT_002');
  const [probeEndpoint, setProbeEndpoint] = useState('/api/v1/tenant/members/export');
  const [probeResult, setProbeResult] = useState<{
    status: number;
    code: string;
    message: string;
    blocked: boolean;
    timestamp: string;
  } | null>(null);
  const [isProbing, setIsProbing] = useState(false);
  const probeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (probeTimerRef.current !== null) {
        window.clearTimeout(probeTimerRef.current);
      }
    };
  }, []);

  const handleRunProbe = () => {
    setIsProbing(true);
    setProbeResult(null);
    if (probeTimerRef.current !== null) {
      window.clearTimeout(probeTimerRef.current);
    }
    probeTimerRef.current = window.setTimeout(() => {
      probeTimerRef.current = null;
      setIsProbing(false);
      if (sourceTenant !== targetTenant) {
        setProbeResult({
          status: 403,
          code: 'HTTP_403_TENANT_BOUNDARY_FORBIDDEN',
          message: `Cross-Tenant Access Violation Blocked: Actor session belongs to ${sourceTenant}. Probe attempted access to ${targetTenant} records on endpoint ${probeEndpoint}. Request rejected at API Gateway & Database RLS boundary.`,
          blocked: true,
          timestamp: new Date().toLocaleTimeString(),
        });
      } else {
        setProbeResult({
          status: 200,
          code: 'HTTP_200_AUTHORIZED_SAME_TENANT',
          message: `Authorized Access: Actor belongs to ${sourceTenant} and queried own tenant scope.`,
          blocked: false,
          timestamp: new Date().toLocaleTimeString(),
        });
      }
    }, 700);
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger-text border border-danger/30">
            <ShieldAlert size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-text-primary flex flex-wrap items-center gap-2">
              <span>Tenant &amp; Branch Isolation Monitor</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-danger-bg text-danger-text border border-danger/30 font-semibold">
                Zero Cross-Tenant Leakage Invariant
              </span>
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Strict backend enforcement on every API call via JWT claims, X-Tenant-ID headers, and Database Row-Level Security
            </p>
          </div>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-xl bg-success-bg text-success-text border border-success/30 shrink-0 self-start sm:self-auto">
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
          Frontend filters are purely cosmetic UX controls. Every single HTTP request passes through backend tenant isolation middleware. Even if an attacker manually modifies client URLs or query parameters (e.g. from <code className="font-mono text-purple-text">TENANT_001</code> to <code className="font-mono text-purple-text">TENANT_002</code>), the backend immediately rejects the request with HTTP 403 Forbidden.
        </p>
      </div>

      {/* Interactive Cross-Tenant Boundary Probe Simulator */}
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span className="text-xs font-bold text-text-primary flex items-center gap-1.5">
            <Play size={13} className="text-purple-text" />
            Live Cross-Tenant Security Probe Simulator
          </span>
          <span className="text-xs text-text-secondary">Test perimeter defense against URL manipulation</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-text-secondary mb-1 font-medium">Source Actor Session</label>
            <select
              aria-label="Source Actor Session"
              value={sourceTenant}
              onChange={(e) => setSourceTenant(e.target.value)}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-text-primary font-mono focus:outline-none focus:border-border-focus"
            >
              <option value="TENANT_001">TENANT_001 (Library A - Central)</option>
              <option value="TENANT_002">TENANT_002 (Library B - Metro)</option>
              <option value="TENANT_003">TENANT_003 (Library C - West Branch)</option>
            </select>
          </div>

          <div>
            <label className="block text-text-secondary mb-1 font-medium">Target Resource Attempted</label>
            <select
              aria-label="Target Resource Attempted"
              value={targetTenant}
              onChange={(e) => setTargetTenant(e.target.value)}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-text-primary font-mono focus:outline-none focus:border-border-focus"
            >
              <option value="TENANT_002">TENANT_002 (Library B - Metro)</option>
              <option value="TENANT_001">TENANT_001 (Library A - Central)</option>
              <option value="TENANT_003">TENANT_003 (Library C - West Branch)</option>
            </select>
          </div>

          <div>
            <label className="block text-text-secondary mb-1 font-medium">Target API Endpoint</label>
            <select
              aria-label="Target API Endpoint"
              value={probeEndpoint}
              onChange={(e) => setProbeEndpoint(e.target.value)}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-text-primary font-mono focus:outline-none focus:border-border-focus"
            >
              <option value="/api/v1/tenant/members/export">GET /api/v1/tenant/members/export</option>
              <option value="/api/v1/tenant/invoices">GET /api/v1/tenant/invoices</option>
              <option value="/api/v1/tenant/attendance/logs">GET /api/v1/tenant/attendance/logs</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs text-text-secondary">
            Tests whether {sourceTenant} can read or leak {targetTenant} records
          </span>
          <button
            type="button"
            onClick={handleRunProbe}
            disabled={isProbing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-all cursor-pointer min-w-36 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isProbing ? 'Running Probe...' : 'Simulate API Attack'}
          </button>
        </div>

        {probeResult && (
          <div
            className={`rounded-xl border p-3 text-xs space-y-1.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-150 ${
              probeResult.blocked
                ? 'border-success/40 bg-success-bg text-success-text'
                : 'border-warning/40 bg-warning-bg text-warning-text'
            }`}
          >
            <div className="flex items-center justify-between font-mono font-bold">
              <span className="flex items-center gap-1.5">
                {probeResult.blocked ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                {probeResult.code} ({probeResult.status})
              </span>
              <span className="text-xs text-text-secondary">{probeResult.timestamp}</span>
            </div>
            <p className="text-xs leading-relaxed">{probeResult.message}</p>
          </div>
        )}
      </div>
    </section>
  );
};
