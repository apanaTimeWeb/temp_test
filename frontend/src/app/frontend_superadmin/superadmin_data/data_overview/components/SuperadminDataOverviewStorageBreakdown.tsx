// components/SuperadminDataOverviewStorageBreakdown.tsx
// RESPONSIBILITY: Renders the storage breakdown cards and visual distribution bars. No API calls.
'use client';

import React from 'react';
import { PieChart, HardDrive, CheckCircle2 } from 'lucide-react';
import type { SuperadminDataOverviewStorageCategory } from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import { formatGigabytes } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/superadmin_data_overview_formatters';

interface SuperadminDataOverviewStorageBreakdownProps {
  storage: SuperadminDataOverviewStorageCategory[] | undefined;
}

const STORAGE_SWATCH_CLASS_BY_HEX: Record<string, string> = {
  '#ec4899': 'sa-swatch-pink',
  '#38bdf8': 'sa-swatch-sky',
  '#facc15': 'sa-swatch-yellow',
  '#a855f7': 'sa-swatch-purple',
};

export function SuperadminDataOverviewStorageBreakdown({ storage }: SuperadminDataOverviewStorageBreakdownProps) {
  if (!storage || storage.length === 0) return null;

  return (
    <div className="p-5 rounded-xl border border-border bg-card shadow-card space-y-4" data-testid="data_overview-storage-breakdown">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-lg bg-purple-bg text-purple-text">
            <PieChart size={18} />
          </span>
          <div>
            <h3 className="text-sm font-bold text-text-primary">Storage Allocation by Component</h3>
            <p className="text-xs text-text-secondary">Encrypted dual-cloud target (AWS S3 + Cloudflare R2)</p>
          </div>
        </div>
        <span className="text-xs text-text-secondary font-mono">AES-256 Verified</span>
      </div>

      {/* Multi-segment visual bar */}
      <div className="w-full h-3 rounded-full bg-surface overflow-hidden flex">
        {storage.map((item) => {
          const swatchClass = STORAGE_SWATCH_CLASS_BY_HEX[item.colorHex.toLowerCase()] ?? 'sa-swatch-default';
          const widthClass = `sa-w-${Math.max(0, Math.min(100, Math.round(item.percentage)))}`;
          return (
            <div
              key={item.category}
              title={`${item.category}: ${item.percentage}%`}
              className={`h-full motion-safe:transition-all ${widthClass} ${swatchClass}`}
            />
          );
        })}
      </div>

      {/* Category Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
        {storage.map((item) => {
          const swatchClass = STORAGE_SWATCH_CLASS_BY_HEX[item.colorHex.toLowerCase()] ?? 'sa-swatch-default';
          return (
            <div key={item.category} className="p-3 rounded-lg bg-surface border border-border">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${swatchClass}`} />
                <span className="text-xs font-semibold text-text-primary truncate">{item.category}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-lg font-bold text-text-primary">{formatGigabytes(item.sizeGb)}</span>
                <span className="text-xs font-semibold text-text-secondary">{item.percentage}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
