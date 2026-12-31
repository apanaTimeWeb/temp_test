'use client';
// RESPONSIBILITY: Render existing active exceptions list inside OverrideModal.

import React from 'react';
import { Trash2 } from 'lucide-react';
import type { TenantModuleOverride } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { isOverrideExpired } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils';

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
        {overrides.map((ovr) => {
          const expired = isOverrideExpired(ovr.expiresAt);
          return (
            <div
              key={ovr.id}
              className="p-3 rounded-xl border border-border bg-surface flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-bold text-text-primary flex flex-wrap items-center gap-1.5">
                  <span>{ovr.tenantName} {ovr.branchName ? `(${ovr.branchName})` : ''}</span>
                  {expired && (
                    <span className="px-1.5 py-0.5 rounded-md bg-danger-bg border border-danger text-danger-text text-xs font-semibold">
                      Expired
                    </span>
                  )}
                </div>
                <div className="text-xs text-text-secondary mt-0.5">
                  Status: <span className={expired ? 'text-text-secondary font-bold line-through' : 'text-warning-text font-bold'}>{ovr.overrideStatus}</span>
                  {ovr.expiresAt ? ` • Expires: ${ovr.expiresAt}` : ''} • {ovr.reason}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDelete(ovr.id)}
                aria-label="Remove Override"
                data-testid={`superadmin_features_overview-existing_overrides-delete-${ovr.id}`}
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                title="Remove Override"
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
