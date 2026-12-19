'use client';
// RESPONSIBILITY: Render existing active exceptions list inside OverrideModal.

import React from 'react';
import { Trash2 } from 'lucide-react';
import type { TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';

interface Props {
  overrides: TenantModuleOverride[];
  onDelete: (overrideId: string) => void;
}

export default function SuperadminFeaturesOverviewExistingOverrides({ overrides, onDelete }: Props) {
  if (overrides.length === 0) return null;
  return (
    <div className="pt-3 border-t border-border">
      <h4 className="text-xs font-bold text-text-primary mb-2">
        Active Exceptions for this Module ({overrides.length})
      </h4>
      <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
        {overrides.map((ovr) => (
          <div
            key={ovr.id}
            className="p-3 rounded-xl border border-border bg-surface flex items-center justify-between gap-2 text-xs"
          >
            <div>
              <div className="font-bold text-text-primary">
                {ovr.tenantName} {ovr.branchName ? `(${ovr.branchName})` : ''}
              </div>
              <div className="text-xs text-text-secondary mt-0.5">
                Status: <span className="text-warning-text font-bold">{ovr.overrideStatus}</span> • {ovr.reason}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDelete(ovr.id)}
              aria-label="Remove Override"
              className="p-1.5 rounded-lg text-text-secondary hover:text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
              title="Remove Override"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
