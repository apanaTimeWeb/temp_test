'use client';
// RESPONSIBILITY: Render branch edit modal with live Parent Plan/Seat/Locker quota preview and server-confirmed save (< 300 lines).
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Edit2, Check, AlertCircle } from 'lucide-react';
import type {
  SuperadminBranchRecord,
  SuperadminLibraryOption,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/types/SuperadminBranchesOverviewTypes';
import SuperadminBranchesOverviewEditModalFields from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewEditModalFields';
import SuperadminBranchesOverviewParentPlanPreview from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewParentPlanPreview';
import {
  isValidBranchWeeklyHolidays,
  isValidBranchWorkingHours,
} from '@/app/frontend_superadmin/superadmin_branches/branches_overview/utils/superadmin_branches_overview_schedule_utils';
import { useModalScrollLock } from '@/lib/useModalScrollLock';

interface SuperadminBranchesOverviewEditModalProps {
  branch: SuperadminBranchRecord | null;
  library?: SuperadminLibraryOption | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    id: string,
    updates: Partial<SuperadminBranchRecord>,
  ) => Promise<{ success: boolean; error?: string }> | { success: boolean; error?: string } | void;
}

export default function SuperadminBranchesOverviewEditModal({
  branch,
  library,
  isOpen,
  onClose,
  onSave,
}: SuperadminBranchesOverviewEditModalProps) {
  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [address, setAddress] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [weeklyHolidays, setWeeklyHolidays] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useModalScrollLock(Boolean(isOpen && branch && mounted));

  useEffect(() => {
    if (!isOpen || !branch) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, branch, isSaving, onClose]);

  useEffect(() => {
    if (branch) {
      setName(branch.name || '');
      setCity(branch.city || '');
      setState(branch.state || '');
      setAddress(branch.address || '');
      setPinCode(branch.pinCode || '');
      setPhone(branch.phone || '');
      setEmail(branch.email || '');
      setWorkingHours(branch.workingHours || '08:00 AM - 10:00 PM');
      const rawHoliday = (branch.weeklyHolidays || 'Sunday').trim();
      setWeeklyHolidays(/^none\b/i.test(rawHoliday) ? 'None' : rawHoliday);
      setErrorMsg(null);
      setIsSaving(false);
    }
  }, [branch, isOpen]);

  if (!isOpen || !branch || !mounted) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setErrorMsg(null);

    if (!name.trim() || !city.trim()) {
      setErrorMsg('Branch name and city are required.');
      return;
    }
    const normalizedWorkingHours = workingHours.trim();
    const normalizedWeeklyHolidays = weeklyHolidays.trim() || 'None';
    if (!isValidBranchWorkingHours(normalizedWorkingHours)) {
      setErrorMsg('Enter valid working hours (for example "06:00 AM - 10:00 PM" or "24x7").');
      return;
    }
    if (!isValidBranchWeeklyHolidays(normalizedWeeklyHolidays)) {
      setErrorMsg('Enter "None" or 1-6 valid weekday names for weekly holidays.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await onSave(branch.id, {
        name: name.trim(),
        city: city.trim(),
        ...(state.trim() ? { state: state.trim() } : {}),
        address: address.trim(),
        pinCode: pinCode.trim(),
        phone: phone.trim(),
        email: email.trim(),
        workingHours: normalizedWorkingHours,
        weeklyHolidays: normalizedWeeklyHolidays,
      });
      if (result && !result.success) {
        setErrorMsg(result.error || 'Failed to update branch details. Please try again.');
        return;
      }
      onClose();
    } catch {
      setErrorMsg('Failed to update branch details. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in fade-in motion-safe:duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div
        className="relative w-full max-w-4xl rounded-2xl border border-border bg-overlay p-6 shadow-dialog text-text-primary max-h-[90vh] overflow-hidden flex flex-col motion-safe:animate-in zoom-in-95 motion-safe:duration-200 ease-out"
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-branch-edit-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSaving}
          aria-label="Close edit branch dialog"
          className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50"
        >
          <X size={18} strokeWidth={2} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <div className="p-2.5 rounded-xl bg-primary-subtle text-primary-text border border-border">
            <Edit2 size={18} strokeWidth={2} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="superadmin-branch-edit-title" className="text-lg font-bold text-text-primary">
                Edit Branch Profile &amp; Software Access
              </h2>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-primary-subtle text-primary-text border border-border">
                {branch.code}
              </span>
            </div>
            <p className="text-xs text-text-secondary">
              Parent Organization: {branch.libraryName} ({branch.libraryId})
            </p>
          </div>
        </div>

        {errorMsg && (
          <div
            data-testid="superadmin_branches_overview-edit-error"
            className="mt-3 p-3 rounded-xl border border-border bg-danger-bg flex items-center gap-2 text-xs text-danger-text"
            role="alert"
          >
            <AlertCircle size={18} strokeWidth={2} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="my-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1 text-xs">
          {/* Branch Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-border bg-card">
              <label htmlFor="superadmin-branch-edit-name" className="block text-xs font-semibold text-text-secondary mb-1">
                Branch Name *
              </label>
              <input
                id="superadmin-branch-edit-name"
                maxLength={100}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-border bg-input p-2.5 text-xs text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus:border-border-focus outline-none"
              />
            </div>
            <div className="p-3 rounded-xl border border-border bg-card">
              <label htmlFor="superadmin-branch-edit-code" className="block text-xs font-semibold text-text-secondary mb-1">
                Branch Code (Fixed System Identifier)
              </label>
              <input
                id="superadmin-branch-edit-code"
                maxLength={30}
                type="text"
                disabled
                value={branch.code}
                className="w-full rounded-xl border border-border bg-surface p-2.5 text-xs text-text-secondary font-mono cursor-not-allowed"
              />
            </div>
          </div>

          {/* Live Parent Library Plan, Seat/Locker Quotas & Portal Modules Preview */}
          {library && <SuperadminBranchesOverviewParentPlanPreview library={library} />}

          {/* Form fields for Location, Help Desk Contact, Schedule & Feature Governance */}
          <SuperadminBranchesOverviewEditModalFields
            city={city}
            setCity={setCity}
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
            workingHours={workingHours}
            setWorkingHours={setWorkingHours}
            weeklyHolidays={weeklyHolidays}
            setWeeklyHolidays={setWeeklyHolidays}
          />

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-11 px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              data-testid="superadmin_branches_overview-edit-submit"
              className="inline-flex min-h-11 items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-xs font-bold text-on-primary shadow-sm motion-safe:transition-all cursor-pointer motion-safe:active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Check size={18} strokeWidth={2} />
              <span>{isSaving ? 'Saving...' : 'Save Branch Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
