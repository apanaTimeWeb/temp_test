// RESPONSIBILITY: Tenant & Branch scope selector with governance context banner and quick bulk controls.
import React from 'react';
import { Building2, GitBranch, Shield, CheckCheck, Ban, RotateCcw } from 'lucide-react';
import type { MockTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/mocks/fixtures/superadmin_features_overview.fixtures';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface ScopeSelectorProps {
  tenantsList: MockTenantOption[];
  selectedTenantId: string;
  selectedBranchId: string;
  selectedTenant?: MockTenantOption;
  selectedBranch?: { id: string; name: string; code: string };
  onSelectTenant: (id: string) => void;
  onSelectBranch: (id: string) => void;
  onEnableAll?: () => void;
  onDisableAll?: () => void;
  onResetAll?: () => void;
}

export default function SuperadminFeaturesOverviewScopeSelector({
  tenantsList,
  selectedTenantId,
  selectedBranchId,
  selectedTenant,
  selectedBranch,
  onSelectTenant,
  onSelectBranch,
  onEnableAll,
  onDisableAll,
  onResetAll,
}: ScopeSelectorProps) {
  const isGlobal = selectedTenantId === 'global';

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-indigo-500/25 bg-white dark:bg-[#0a0d24]/90 backdrop-blur-xl shadow-xl space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Tenant Scope Dropdown */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
            <span className="p-1.5 rounded-lg bg-teal-500/15 border border-teal-500/30">
              <Building2 size={16} />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Governance Scope:
            </span>
          </div>

          <div className="min-w-[260px]">
            <SearchableCombobox
              options={[
                { value: 'global', label: '🌐 Platform-Wide Defaults (All Libraries)' },
                ...tenantsList.map((tenant): ComboboxOption => ({
                  value: tenant.id,
                  label: `🏢 ${tenant.name}`,
                  subLabel: `${tenant.planTier} Tier`,
                })),
              ]}
              value={selectedTenantId}
              onChange={onSelectTenant}
              placeholder="Select Governance Scope..."
              searchPlaceholder="Search library..."
              clearable={false}
              countLabel="libraries"
            />
          </div>

          {/* Branch Dropdown if tenant selected */}
          {!isGlobal && selectedTenant && (
            <div className="flex items-center gap-2 min-w-[220px]">
              <GitBranch size={16} className="text-slate-600 dark:text-slate-400 shrink-0" />
              <SearchableCombobox
                options={[
                  { value: 'all', label: 'All Branches (Tenant-Wide)' },
                  ...selectedTenant.branches.map((branch): ComboboxOption => ({
                    value: branch.id,
                    label: `📍 ${branch.name}`,
                    subLabel: branch.code,
                  })),
                ]}
                value={selectedBranchId}
                onChange={onSelectBranch}
                placeholder="Select Branch..."
                searchPlaceholder="Search branch..."
                clearable={false}
                countLabel="branches"
              />
            </div>
          )}
        </div>

        {/* Status Pill & Bulk Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isGlobal ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 font-semibold shadow-xs">
              <Shield size={14} /> Level 1: Global Platform Switches & Base Plan Matrix
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-bold shadow-xs">
                <Shield size={14} /> Scope: {selectedTenant?.name} [{selectedTenant?.planTier} Tier]
                {selectedBranch ? ` • Branch: ${selectedBranch.name}` : ' • All Branches'}
              </span>

              {/* Bulk Control Buttons */}
              {onEnableAll && onDisableAll && onResetAll && (
                <div className="flex items-center gap-1.5 ml-1">
                  <button
                    type="button"
                    onClick={onEnableAll}
                    title="Enable all 16 modules for this library"
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-bold flex items-center gap-1 motion-safe:transition-all cursor-pointer shadow-xs active:scale-95"
                  >
                    <CheckCheck size={13} />
                    <span>Enable All</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDisableAll}
                    title="Disable all 16 modules for this library"
                    className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-700 dark:text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-bold flex items-center gap-1 motion-safe:transition-all cursor-pointer shadow-xs active:scale-95"
                  >
                    <Ban size={13} />
                    <span>Disable All</span>
                  </button>

                  <button
                    type="button"
                    onClick={onResetAll}
                    title="Reset all custom overrides back to plan defaults"
                    className="px-3 py-1.5 rounded-xl bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/30 border border-indigo-500/40 text-xs font-bold flex items-center gap-1 motion-safe:transition-all cursor-pointer shadow-xs active:scale-95"
                  >
                    <RotateCcw size={13} />
                    <span>Reset Plan</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}