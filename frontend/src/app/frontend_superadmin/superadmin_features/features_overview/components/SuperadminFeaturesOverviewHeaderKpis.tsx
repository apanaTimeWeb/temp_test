// RESPONSIBILITY: KPI summary cards and main header for SuperAdmin Feature & Module Governance.
'use client';

import React from 'react';
import { Sliders, ShieldCheck, ShieldAlert, Layers, KeyRound, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PlatformModuleState, TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';

interface HeaderKpisProps {
  platformStates: PlatformModuleState[];
  overrides: TenantModuleOverride[];
  totalCatalogCount?: number;
  activeTabCount?: number;
  scopedOverridesCount?: number;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function SuperadminFeaturesOverviewHeaderKpis({
  platformStates,
  overrides,
  totalCatalogCount,
  activeTabCount,
  scopedOverridesCount,
  onRefresh,
  isRefreshing = false,
}: HeaderKpisProps) {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');
  const shownCount = activeTabCount ?? (platformStates.length > 0 ? platformStates.length : ALL_16_LIBRARY_MODULES.length);
  const totalModules = totalCatalogCount ?? shownCount;
  const globallyActiveCount = platformStates.filter((s) => s.platformDefault).length;
  const globallyDisabledCount = Math.max(0, platformStates.length - globallyActiveCount);
  const activeOverridesCount = scopedOverridesCount ?? overrides.length;

  return (
    <div className="space-y-4">
      {/* ── Main Banner ── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary shadow-card text-on-primary shrink-0">
              <Sliders size={22} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary">
                  {t('title')}
                </h1>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-info-bg text-info-text border border-border">
                  {t('badge')}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-1 max-w-3xl leading-relaxed">
                {t('subtitle')}
              </p>
            </div>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover disabled:opacity-50 border border-border rounded-xl motion-safe:transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw size={14} className={isRefreshing ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
              <span>{t('refresh')}</span>
            </button>
          )}
        </div>
      </div>

      {/* ── 4 KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {/* Total Modules */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>{t('kpi_total_title')}</span>
            <span className="p-1.5 rounded-lg bg-info-bg border border-border text-info-text">
              <Layers size={14} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-black text-text-primary tracking-tight tabular-nums">{totalModules}</div>
          <div className="text-xs text-text-secondary">
            {totalCatalogCount ? t('kpi_total_sub_scoped', { count: shownCount }) : t('kpi_total_sub')}
          </div>
        </div>

        {/* Globally Enabled */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>{t('kpi_enabled_title')}</span>
            <span className="p-1.5 rounded-lg bg-success-bg border border-border text-success-text">
              <ShieldCheck size={14} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-black text-success-text tracking-tight tabular-nums">{globallyActiveCount}</div>
          <div className="text-xs text-text-secondary">{t('kpi_enabled_sub')}</div>
        </div>

        {/* Platform Killswitch */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>{t('kpi_killswitch_title')}</span>
            <span className="p-1.5 rounded-lg bg-danger-bg border border-border text-danger-text">
              <ShieldAlert size={14} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-black text-danger-text tracking-tight tabular-nums">{globallyDisabledCount}</div>
          <div className="text-xs text-text-secondary">{t('kpi_killswitch_sub')}</div>
        </div>

        {/* Active Overrides */}
        <div className="p-4 rounded-2xl border border-border bg-card shadow-card flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
            <span>{t('kpi_overrides_title')}</span>
            <span className="p-1.5 rounded-lg bg-warning-bg border border-border text-warning-text">
              <KeyRound size={14} aria-hidden="true" />
            </span>
          </div>
          <div className="text-2xl font-black text-warning-text tracking-tight tabular-nums">{activeOverridesCount}</div>
          <div className="text-xs text-text-secondary">
            {scopedOverridesCount !== undefined && scopedOverridesCount !== overrides.length
              ? t('kpi_overrides_sub_global', { total: overrides.length })
              : t('kpi_overrides_sub')}
          </div>
        </div>
      </div>
    </div>
  );
}