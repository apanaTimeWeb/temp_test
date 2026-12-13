// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementBranchExportCard.tsx
'use client';

/**
 * @file SuperadminDataExportManagementBranchExportCard.tsx
 * @description Quick card for configuring and initiating Branch-Specific Data Exports (Feature 5).
 */

import React from 'react';
import { GitBranch, Download, Layers, ShieldCheck } from 'lucide-react';
import type { TenantOption, BranchOption } from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';
import { formatNumberWithCommas } from '@/app/frontend_superadmin/superadmin_data/data_export_management/utils/superadmin_data_export_management_formatters';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface BranchExportCardProps {
  tenants: TenantOption[];
  branches: BranchOption[];
  onInitiateExport: (tenantId: string, branchId: string) => void;
}

export function SuperadminDataExportManagementBranchExportCard({
  tenants,
  branches,
  onInitiateExport,
}: BranchExportCardProps) {
  const [selectedTenantId, setSelectedTenantId] = React.useState<string>(
    tenants[0]?.id ?? ''
  );

  const availableBranches = React.useMemo(() => {
    return branches.filter((b) => b.tenantId === selectedTenantId);
  }, [branches, selectedTenantId]);

  const [selectedBranchId, setSelectedBranchId] = React.useState<string>('');

  React.useEffect(() => {
    if (!selectedTenantId && tenants.length > 0) {
      setSelectedTenantId(tenants[0].id);
    }
  }, [tenants, selectedTenantId]);

  React.useEffect(() => {
    if (availableBranches.length > 0) {
      setSelectedBranchId(availableBranches[0].id);
    } else {
      setSelectedBranchId('');
    }
  }, [availableBranches]);

  const currentBranch = availableBranches.find((b) => b.id === selectedBranchId);

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-card flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="p-2.5 rounded-xl bg-purple-bg text-purple-text">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              Branch-Specific Data Extraction
            </h2>
            <p className="text-xs text-text-secondary">
              Extract catalogs and circulation records scoped to a single branch location.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-primary mb-1">
                Parent Library
              </label>
              <SearchableCombobox
                options={tenants.map((t): ComboboxOption => ({
                  value: t.id,
                  label: t.name,
                }))}
                value={selectedTenantId}
                onChange={setSelectedTenantId}
                placeholder="Select Parent Library..."
                searchPlaceholder="Search library..."
                clearable={false}
                countLabel="libraries"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-primary mb-1">
                Target Branch
              </label>
              <SearchableCombobox
                options={availableBranches.map((b): ComboboxOption => ({
                  value: b.id,
                  label: b.name,
                  subLabel: b.code,
                }))}
                value={selectedBranchId}
                onChange={setSelectedBranchId}
                disabled={availableBranches.length === 0}
                placeholder="Select Target Branch..."
                searchPlaceholder="Search branch..."
                clearable={false}
                countLabel="branches"
              />
            </div>
          </div>

          {currentBranch && (
            <div className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-text-secondary">
                <Layers className="w-4 h-4 text-purple-text shrink-0" />
                <span>Branch Inventory Count:</span>
              </div>
              <span className="font-semibold text-text-primary font-mono">
                {formatNumberWithCommas(currentBranch.recordCount)}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-xs text-success-text">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Scoped branch-level isolation filter applied.</span>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-border">
        <button
          type="button"
          onClick={() => onInitiateExport(selectedTenantId, selectedBranchId)}
          disabled={!selectedBranchId}
          className="group w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-on-primary bg-primary hover:bg-primary-hover disabled:opacity-50 rounded-xl shadow-card motion-safe:hover:scale-[1.01] motion-safe:active:scale-[0.98] motion-safe:transition-all motion-safe:duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <span className="p-1 rounded-md bg-surface/20 text-on-primary border border-border/30 motion-safe:group-hover:scale-110 motion-safe:transition-transform">
            <Download className="w-3.5 h-3.5" />
          </span>
          <span>Export Branch Data</span>
        </button>
      </div>
    </div>
  );
}
