// components/SuperadminDataOverviewStorageBreakdown.tsx
// RESPONSIBILITY: Renders honest PostgreSQL relation storage breakdown cards with MB/GB precision and EN/HI i18n.
'use client';

import React from 'react';
import { PieChart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminDataOverviewStorageCategory } from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import { formatGigabytes, getStorageSwatchClass } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/superadmin_data_overview_formatters';

interface SuperadminDataOverviewStorageBreakdownProps {
  storage: SuperadminDataOverviewStorageCategory[] | undefined;
}

export function SuperadminDataOverviewStorageBreakdown({ storage }: SuperadminDataOverviewStorageBreakdownProps) {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  if (!storage || storage.length === 0) return null;

  return (
    <div className="p-5 rounded-xl border border-border bg-card shadow-card space-y-4" data-testid="data_overview-storage-breakdown">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-lg bg-purple-bg text-purple-text">
            <PieChart size={18} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-text-primary">{t('STORAGE_TITLE')}</h3>
            <p className="text-xs text-text-secondary">{t('STORAGE_SUBTITLE')}</p>
          </div>
        </div>
        <span className="text-xs text-text-secondary font-mono">{t('STORAGE_ENGINE_BADGE')}</span>
      </div>

      <div className="w-full h-3 rounded-full bg-surface overflow-hidden flex">
        {storage.map((item, idx) => {
          const swatchClass = getStorageSwatchClass(item.variant, idx);
          const pct = Math.max(0, Math.min(100, Math.round(item.percentage)));
          return (
            <div
              key={item.category}
              title={`${item.category}: ${item.percentage}%`}
              style={{ width: `${pct}%` }}
              className={`h-full motion-safe:transition-all ${swatchClass}`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
        {storage.map((item, idx) => {
          const swatchClass = getStorageSwatchClass(item.variant, idx);
          return (
            <div key={item.category} className="p-3 rounded-lg bg-surface border border-border">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${swatchClass}`} aria-hidden="true" />
                <span className="text-xs font-semibold text-text-primary truncate">{item.category}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-lg font-bold text-text-primary tabular-nums">{formatGigabytes(item.sizeGb, item.sizeMb)}</span>
                <span className="text-xs font-semibold text-text-secondary tabular-nums">{item.percentage}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
