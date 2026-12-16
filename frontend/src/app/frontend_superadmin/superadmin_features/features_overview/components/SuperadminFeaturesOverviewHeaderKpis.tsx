// RESPONSIBILITY: KPI summary cards and main header for SuperAdmin Feature & Module Governance.
import React from 'react';
import { Sliders, ShieldCheck, ShieldAlert, Layers, KeyRound, RefreshCw } from 'lucide-react';
import type { PlatformModuleState, TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';

interface HeaderKpisProps {
  platformStates: PlatformModuleState[];
  overrides: TenantModuleOverride[];
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function SuperadminFeaturesOverviewHeaderKpis({
  platformStates,
  overrides,
  onRefresh,
  isRefreshing = false,
}: HeaderKpisProps) {
  const totalModules = ALL_16_LIBRARY_MODULES.length;
  const globallyActiveCount = platformStates.filter((s) => s.platformDefault).length;
  const globallyDisabledCount = totalModules - globallyActiveCount;
  const activeOverridesCount = overrides.length;

  return (
    <div className="space-y-4">
      {/* ── Main Banner ── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary shadow-card text-on-primary shrink-0">
              <Sliders size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary">
                  07. Feature & Module Control
                </h1>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-info-bg text-info-text border border-border">
                  3-Tier Hierarchy + API Guard
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-1 max-w-3xl leading-relaxed">
                Platform Default (System-Wide), Plan Entitlement (Tier-Wise), & Account/Branch Overrides with backend API denial enforcement.
              </p>
            </div>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>

      {/* ── 4 KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {/* Total Modules */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Total Library Modules</span>
            <span className="p-1.5 rounded-lg bg-info-bg border border-border text-info-text">
              <Layers size={14} />
            </span>
          </div>
          <div className="text-2xl font-black text-text-primary tracking-tight">{totalModules}</div>
          <div className="text-xs text-text-secondary">Full SaaS capability catalog</div>
        </div>

        {/* Globally Enabled */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Globally Enabled (L1)</span>
            <span className="p-1.5 rounded-lg bg-success-bg border border-border text-success-text">
              <ShieldCheck size={14} />
            </span>
          </div>
          <div className="text-2xl font-black text-success-text tracking-tight">{globallyActiveCount}</div>
          <div className="text-xs text-text-secondary">Platform defaults active</div>
        </div>

        {/* Platform Killswitch */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Platform Killswitch (L1)</span>
            <span className="p-1.5 rounded-lg bg-danger-bg border border-border text-danger-text">
              <ShieldAlert size={14} />
            </span>
          </div>
          <div className="text-2xl font-black text-danger-text tracking-tight">{globallyDisabledCount}</div>
          <div className="text-xs text-text-secondary">Globally blocked system-wide</div>
        </div>

        {/* Active Overrides */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>Active Overrides (L3)</span>
            <span className="p-1.5 rounded-lg bg-warning-bg border border-border text-warning-text">
              <KeyRound size={14} />
            </span>
          </div>
          <div className="text-2xl font-black text-warning-text tracking-tight">{activeOverridesCount}</div>
          <div className="text-xs text-text-secondary">Custom tenant/branch rules</div>
        </div>
      </div>
    </div>
  );
}