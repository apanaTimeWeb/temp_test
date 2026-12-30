// RESPONSIBILITY: Tenant & Branch scope selector with governance context banner and quick bulk controls.
import React from 'react';
import { Building2, GitBranch, Shield, CheckCheck, Ban, RotateCcw } from 'lucide-react';
import type { FeatureTenantOption } from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface ScopeSelectorProps {
  tenantsList: FeatureTenantOption[];
  selectedTenantId: string;
  selectedBranchId: string;
  selectedTenant?: FeatureTenantOption;
  selectedBranch?: { id: string; name: string; code: string };
  onSelectTenant: (id: string) => void;
  onSelectBranch: (id: string) => void;
  onEnableAll?: () => void;
  onDisableAll?: () => void;
  onResetAll?: () => void;
  onGlobalEnableAll?: () => void;
  onGlobalDisableAll?: () => void;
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
  onGlobalEnableAll,
  onGlobalDisableAll,
}: ScopeSelectorProps) {
  const isGlobal = selectedTenantId === 'global';

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card shadow-card space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Tenant Scope Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center gap-2 text-info-text">
            <span className="p-1.5 rounded-lg bg-info-bg border border-border">
              <Building2 size={16} />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
              Governance Scope:
            </span>
          </div>

          <div className="min-w-0 sm:min-w-[260px]">
            <SearchableCombobox
              id="features-overview-tenant-scope"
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

          {/* Branch Scope Dropdown (read-only {id, name, code} for per-branch feature override target) */}
          {!isGlobal && selectedTenant && (
            <div className="flex flex-col gap-1 min-w-0 sm:min-w-[240px]">
              <span className="text-xs font-semibold text-text-secondary">
                Branch Scope (Feature Override Target)
              </span>
              <div className="flex items-center gap-2">
                <GitBranch size={16} className="text-text-secondary shrink-0" />
                <SearchableCombobox
                  id="features-overview-branch-scope"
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
            </div>
          )}
        </div>

        {/* Status Pill & Bulk Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {isGlobal ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-info-bg text-info-text border border-border font-semibold">
                <Shield size={14} /> Level 1: Global Platform Switches & Base Plan Matrix
              </span>
              {onGlobalEnableAll && onGlobalDisableAll && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="superadmin_features-global-enable-all"
                    onClick={onGlobalEnableAll}
                    title="Enable all modules across Platform Default & all plans in active tab"
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-success-bg text-success-text hover:opacity-90 border border-border text-xs font-bold flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <CheckCheck size={13} />
                    <span>Enable All</span>
                  </button>
                  <button
                    type="button"
                    data-testid="superadmin_features-global-disable-all"
                    onClick={onGlobalDisableAll}
                    title="Disable all non-core modules across Platform Default in active tab"
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-danger-bg text-danger-text hover:opacity-90 border border-border text-xs font-bold flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Ban size={13} />
                    <span>Disable All</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-warning-bg text-warning-text border border-border font-bold">
                <Shield size={14} /> Scope: {selectedTenant?.name} [{selectedTenant?.planTier} Tier]
                {selectedBranch ? ` • Branch: ${selectedBranch.name}` : ' • All Branches'}
              </span>

              {/* Bulk Control Buttons */}
              {onEnableAll && onDisableAll && onResetAll && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onEnableAll}
                    title="Enable all modules in active tab for this library"
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-success-bg text-success-text hover:opacity-90 border border-border text-xs font-bold flex items-center gap-1 motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <CheckCheck size={13} />
                    <span>Enable All</span>
                  </button>

                  <button
                    type="button"
                    onClick={onDisableAll}
                    title="Disable all non-core modules in active tab for this library"
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-danger-bg text-danger-text hover:opacity-90 border border-border text-xs font-bold flex items-center gap-1 motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Ban size={13} />
                    <span>Disable All</span>
                  </button>

                  <button
                    type="button"
                    onClick={onResetAll}
                    title="Reset all custom overrides back to plan defaults"
                    className="min-h-11 px-3 py-1.5 rounded-xl bg-info-bg text-info-text hover:opacity-90 border border-border text-xs font-bold flex items-center gap-1 motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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