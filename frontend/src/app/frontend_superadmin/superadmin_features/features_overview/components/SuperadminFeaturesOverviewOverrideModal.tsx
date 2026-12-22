// RESPONSIBILITY: Modal dialog for managing Level 3 Account & Branch custom overrides.
import React, { useState, useEffect } from 'react';
import { X, KeyRound, AlertTriangle } from 'lucide-react';
import SuperadminFeaturesOverviewExistingOverrides from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesOverviewExistingOverrides';
import type {
  ModuleDefinition,
  TenantModuleOverride,
  FeatureTenantOption,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { TENANT_MODULE_OVERRIDE_SCHEMA } from '@/app/frontend_superadmin/superadmin_features/features_overview/schemas/superadmin_features_overview.schema';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { SuperadminFeaturesToggleSwitch } from '@/app/frontend_superadmin/superadmin_features/features_overview/components/SuperadminFeaturesToggleSwitch';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface OverrideModalProps {
  module: ModuleDefinition;
  tenants: FeatureTenantOption[];
  overrides: TenantModuleOverride[];
  currentTenantId: string;
  onClose: () => void;
  onSave: (override: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>) => void;
  onDelete: (overrideId: string) => void;
}

export default function SuperadminFeaturesOverviewOverrideModal({
  module,
  tenants,
  overrides,
  currentTenantId,
  onClose,
  onSave,
  onDelete,
}: OverrideModalProps) {
  useModalScrollLock(true);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const isCore = Boolean(module.isCore);
  const initialTenantId = currentTenantId !== 'global' ? currentTenantId : (tenants[0]?.id ?? '');
  const [tenantId, setTenantId] = useState<string>(initialTenantId);
  useEffect(() => { if (!tenantId && currentTenantId === 'global' && tenants[0]?.id) setTenantId(tenants[0].id); }, [tenants, tenantId, currentTenantId]);
  const [branchId, setBranchId] = useState<string>('');
  const [portalScope, setPortalScope] = useState<'ADMIN' | 'MANAGER' | 'BOTH'>(module.portalScope ?? 'BOTH');
  const [overrideStatus, setOverrideStatus] = useState<'Force_Enabled' | 'Force_Disabled'>('Force_Enabled');
  const [reason, setReason] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<'tenant' | 'reason' | null>(null);

  const selectedTenant = tenants.find((t) => t.id === tenantId);
  const selectedBranch = selectedTenant?.branches.find((b) => b.id === branchId);
  const moduleOverrides = overrides.filter((o) => o.moduleId === module.id);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const payload = {
      tenantId,
      tenantName: selectedTenant?.name ?? tenantId,
      branchId: branchId || undefined,
      branchName: selectedBranch?.name || undefined,
      portalScope: module.portalScope && module.portalScope !== 'BOTH' ? module.portalScope : portalScope,
      moduleId: module.id,
      moduleName: module.name,
      overrideStatus: isCore ? 'Force_Enabled' : overrideStatus,
      reason,
      expiresAt: expiresAt || undefined,
    };

    const result = TENANT_MODULE_OVERRIDE_SCHEMA.safeParse(payload);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      const fieldPath = String(firstIssue?.path?.[0] ?? '');
      setInvalidField(fieldPath === 'tenantId' ? 'tenant' : 'reason');
      setErrorMessage(firstIssue?.message ?? 'Invalid override details.');
      return;
    }
    setInvalidField(null);

    onSave(payload);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-overlay-backdrop backdrop-blur-md overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="override-modal-title"
        className="w-full max-w-xl rounded-3xl border border-border bg-overlay text-text-primary shadow-dialog overflow-hidden flex flex-col max-h-[90vh] motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-warning-bg border border-border text-warning-text">
              <KeyRound size={20} />
            </span>
            <div>
              <h2 id="override-modal-title" className="text-base font-bold text-text-primary">Custom Exception Override</h2>
              <p className="text-xs text-text-secondary">
                Module: <span className="text-text-primary font-semibold">{module.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close override modal"
            className="p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4">
          {errorMessage && (
            <div role="alert" className="p-3 rounded-xl bg-danger-bg border border-border text-danger-text text-xs flex items-center gap-2">
              <AlertTriangle size={15} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Target Tenant Organization */}
          <div>
            <label htmlFor="override-tenant-select" className="block text-xs font-bold text-text-primary mb-1.5">
              Target Library Organization *
            </label>
            <SearchableCombobox
              id="override-tenant-select"
              options={tenants.map((t): ComboboxOption => ({
                value: t.id,
                label: t.name,
                subLabel: `${t.code} - ${t.planTier} Tier`,
              }))}
              value={tenantId}
              onChange={(val) => {
                setTenantId(val);
                setBranchId('');
                if (invalidField === 'tenant') setInvalidField(null);
              }}
              aria-invalid={invalidField === 'tenant'}
              aria-describedby={invalidField === 'tenant' ? 'override-tenant-error' : undefined}
              placeholder="Select Library Organization..."
              searchPlaceholder="Search library or code..."
              clearable={false}
              countLabel="libraries"
            />
            {invalidField === 'tenant' && errorMessage && (
              <p id="override-tenant-error" role="alert" className="text-danger-text text-xs mt-1">
                {errorMessage}
              </p>
            )}
          </div>

          {/* Branch Target (Optional) */}
          <div>
            <label className="block text-xs font-bold text-text-primary mb-1.5">
              Branch Scope (Optional)
            </label>
            <SearchableCombobox
              options={[
                { value: '', label: 'Whole Organization (All Branches)' },
                ...(selectedTenant?.branches ?? []).map((b): ComboboxOption => ({
                  value: b.id,
                  label: b.name,
                  subLabel: b.code,
                })),
              ]}
              value={branchId}
              onChange={setBranchId}
              placeholder="Whole Organization (All Branches)"
              searchPlaceholder="Search branch..."
              clearable={false}
              countLabel="branches"
            />
            <p className="text-xs text-text-secondary mt-1">
              Leave blank to apply this override to all branches of this organization.
            </p>
          </div>

          {/* Portal Scope Selector (locked for granular Admin/Manager items) */}
          <div>
            <label htmlFor="override-portal-scope" className="block text-xs font-bold text-text-primary mb-1.5">
              Portal Scope
            </label>
            <select
              id="override-portal-scope"
              data-testid="superadmin_features-override-portal-scope"
              value={module.portalScope && module.portalScope !== 'BOTH' ? module.portalScope : portalScope}
              disabled={Boolean(module.portalScope && module.portalScope !== 'BOTH')}
              onChange={(e) => setPortalScope(e.target.value as 'ADMIN' | 'MANAGER' | 'BOTH')}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring disabled:opacity-60"
            >
              <option value="BOTH">Both Portals (Admin &amp; Manager)</option>
              <option value="ADMIN">Admin Portal Only</option>
              <option value="MANAGER">Manager Portal Only</option>
            </select>
          </div>

          {/* Action: Force Enabled or Force Disabled Toggle */}
          <div className="p-4 rounded-2xl border border-border bg-surface space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <label className="block text-xs font-bold text-text-primary">
                  Override Enforcement State
                </label>
                <p className="text-xs text-text-secondary mt-0.5">
                  {isCore
                    ? 'Core mandatory module — Force Disable is locked to prevent portal lockout.'
                    : overrideStatus === 'Force_Enabled'
                      ? 'Force Enable: Grant access even if plan restricts'
                      : 'Force Disable: Deny access even if plan permits'}
                </p>
              </div>
              <SuperadminFeaturesToggleSwitch
                checked={isCore ? true : overrideStatus === 'Force_Enabled'}
                disabled={isCore}
                onChange={(checked) => setOverrideStatus(checked ? 'Force_Enabled' : 'Force_Disabled')}
                size="md"
                labelOn="ON"
                labelOff="OFF"
              />
            </div>
          </div>

          {/* Audit Reason */}
          <div>
            <label htmlFor="override-reason" className="block text-xs font-bold text-text-primary mb-1.5">
              Audit Justification / Reason *
            </label>
            <textarea
              id="override-reason"
              maxLength={200}
              required
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (invalidField === 'reason') setInvalidField(null);
              }}
              aria-invalid={invalidField === 'reason'}
              aria-describedby={invalidField === 'reason' ? 'override-reason-error' : undefined}
              placeholder="e.g., Granted 30-day trial for marketing campaign or compliance block..."
              rows={2}
              className={`w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border bg-input text-text-primary placeholder:text-text-secondary focus:outline-hidden focus:ring-2 ${invalidField === 'reason' ? 'border-danger-border focus:ring-focus-ring' : 'border-border focus:ring-focus-ring'}`}
            />
            {invalidField === 'reason' && errorMessage && (
              <p id="override-reason-error" role="alert" className="text-danger-text text-xs mt-1">
                {errorMessage}
              </p>
            )}
          </div>

          {/* Expiry Date (Optional) */}
          <div>
            <label htmlFor="override-expires-at" className="block text-xs font-bold text-text-primary mb-1.5">
              Optional Expiry Date (Temporary Exception)
            </label>
            <input
              id="override-expires-at" name="expiresAt" maxLength={100} type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-border bg-input text-text-primary focus:outline-hidden focus:ring-2 focus:ring-focus-ring"
            />
          </div>

          <SuperadminFeaturesOverviewExistingOverrides overrides={moduleOverrides} onDelete={onDelete} />

          {/* Action buttons */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2 rounded-xl border border-border bg-surface text-text-primary text-xs font-semibold hover:bg-surface-hover motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Save Custom Override
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}