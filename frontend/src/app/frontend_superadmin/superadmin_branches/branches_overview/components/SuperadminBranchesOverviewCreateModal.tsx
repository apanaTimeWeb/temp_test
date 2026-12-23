'use client';
// RESPONSIBILITY: Render complete branch creation dialog with unique code validation and tenant scoping (< 300 lines).
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, GitBranch, AlertCircle, Building2, Sparkles } from 'lucide-react';
import type { SuperadminBranchRecord, SuperadminLibraryOption } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import SuperadminBranchesOverviewQuotaBlockBanner from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewQuotaBlockBanner';
import SuperadminBranchesOverviewParentPlanPreview from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewParentPlanPreview';
import SuperadminBranchesOverviewCreateModalFields from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewCreateModalFields';
import { useSuperadminBranchesCreateModalForm } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/hooks/useSuperadminBranchesCreateModalForm';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { SearchableCombobox } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminBranchesOverviewCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableLibraries: SuperadminLibraryOption[];
  existingCodes: string[];
  onSubmit: (data: Omit<SuperadminBranchRecord, 'id' | 'createdAt' | 'status'>) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string };
}

export default function SuperadminBranchesOverviewCreateModal({
  isOpen,
  onClose,
  availableLibraries,
  existingCodes,
  onSubmit,
}: SuperadminBranchesOverviewCreateModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useModalScrollLock(Boolean(isOpen && mounted));

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const {
    libraryId, libraryOptions, parentLib, isLimitReached, errorMsg,
    name, setName, city, state, setState, address, setAddress,
    pinCode, setPinCode, phone, setPhone, email, setEmail,
    managerName, setManagerName, managerEmail, setManagerEmail, managerPhone, setManagerPhone,
    capacity, setCapacity, workingHours, setWorkingHours, weeklyHolidays, setWeeklyHolidays,
    handleLibraryChange, handleCityChange, handleSubmit,
  } = useSuperadminBranchesCreateModalForm({ availableLibraries, existingCodes, onSubmit, onClose });

  if (!isOpen || !mounted) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in fade-in motion-safe:duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-4xl rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary max-h-[90vh] overflow-hidden flex flex-col motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close create branch dialog"
          className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-primary-subtle text-primary-text border border-border">
            <GitBranch size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-text-primary">Create New Branch (SuperAdmin Only)</h2>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-success-bg text-success-text border border-border">
                PROVISIONING
              </span>
            </div>
            <p className="text-xs text-text-secondary">Scoped branch provisioning with duplicate code protection</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-3 p-3 rounded-xl border border-border bg-danger-bg flex items-center gap-2 text-xs text-danger-text" role="alert">
            <AlertCircle size={15} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="my-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1 text-xs">
          {/* Library Account Selection */}
          <div className="p-3.5 rounded-xl border border-border bg-surface">
            <label className="block text-xs font-bold text-text-primary mb-1 flex items-center gap-1.5">
              <Building2 size={13} className="text-text-primary" />
              <span>Parent Library Account (Strict Tenant Scope) *</span>
            </label>
            <SearchableCombobox
              options={libraryOptions}
              value={libraryId}
              onChange={handleLibraryChange}
              placeholder="Select parent library..."
              searchPlaceholder="Search by name..."
              aria-invalid={false}
              data-testid="superadmin-branch-create-library-select"
            />
          </div>

          {/* Parent Library Active Plan, Quotas & Read-Only Module Preview */}
          {parentLib && <SuperadminBranchesOverviewParentPlanPreview library={parentLib} />}

          {/* Quota Limit Blocking Banner */}
          {isLimitReached && parentLib && (
            <SuperadminBranchesOverviewQuotaBlockBanner library={parentLib} />
          )}

          {/* Branch Name & Auto-Generated Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-border bg-card">
              <label className="block text-xs font-semibold text-text-secondary mb-1">Branch Name *</label>
              <input
                maxLength={100}
                type="text"
                required
                placeholder="e.g. Connaught Place Premier Hub"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus outline-none"
              />
            </div>
            <div className="p-3 rounded-xl border border-border bg-card">
              <span className="block text-xs font-semibold text-text-secondary mb-1">Unique Branch Code</span>
              <div
                data-testid="superadmin_branches_overview-create-code-auto"
                className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-xs text-text-secondary"
              >
                <Sparkles size={18} strokeWidth={2} className="text-primary-text shrink-0" />
                <span className="font-medium text-text-primary">Auto-generated on create</span>
                <span className="ms-auto font-mono text-text-secondary">BR-CITY-XXXX</span>
              </div>
            </div>
          </div>

          {/* Extracted form fields for Location, Manager, Operations */}
          <SuperadminBranchesOverviewCreateModalFields
            city={city}
            onCityChange={handleCityChange}
            state={state}
            setState={setState}
            pinCode={pinCode}
            setPinCode={setPinCode}
            address={address}
            setAddress={setAddress}
            phone={phone}
            setPhone={setPhone}
            email={email}
            setEmail={setEmail}
            managerName={managerName}
            setManagerName={setManagerName}
            managerEmail={managerEmail}
            setManagerEmail={setManagerEmail}
            managerPhone={managerPhone}
            setManagerPhone={setManagerPhone}
            capacity={capacity}
            setCapacity={setCapacity}
            workingHours={workingHours}
            setWorkingHours={setWorkingHours}
            weeklyHolidays={weeklyHolidays}
            setWeeklyHolidays={setWeeklyHolidays}
          />

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:bg-surface-elevated motion-safe:transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLimitReached}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold text-on-primary shadow-sm motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 ${
                isLimitReached
                  ? 'bg-surface opacity-60 cursor-not-allowed text-muted'
                  : 'bg-primary hover:bg-primary-hover'
              }`}
            >
              {isLimitReached ? 'Creation Blocked (Quota Reached)' : 'Create & Provision Branch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
