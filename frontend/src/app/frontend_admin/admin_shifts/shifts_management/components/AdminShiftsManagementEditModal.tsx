'use client';
// RESPONSIBILITY: Edit shift details, timings, monthly fee, and active state for shifts management.

import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { getAdminShiftsManagementCurrencySymbol } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementCurrency';
import { formatShiftTime12h } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementTime';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Banknote, Building2, Clock, Moon, Power, Save, Sun, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface AdminShiftsManagementEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift: AdminShiftsShift | null;
  onSaveShift: (updatedShift: AdminShiftsShift) => void | boolean | Promise<void | boolean>;
  branches?: readonly { id: string; name: string }[];
}

const EMPTY_BRANCHES: readonly { id: string; name: string }[] = [];

function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) return cleaned;
  return cleaned.slice(0, dotIndex + 1) + cleaned.slice(dotIndex + 1).replace(/\./g, '');
}

function parseDecimalInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '.') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function AdminShiftsManagementEditModal({
  isOpen,
  onClose,
  shift,
  onSaveShift,
  branches = EMPTY_BRANCHES,
}: AdminShiftsManagementEditModalProps) {
  const t = useTranslations('ADMIN_SHIFTS');
  const getLabel = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]) ? t(key as Parameters<typeof t>[0]) : fallback;
  const currencySymbol = getAdminShiftsManagementCurrencySymbol(useLocale(), shift?.currency ?? 'INR');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('14:00');
  const [monthlyPrice, setMonthlyPrice] = useState('700');
  const [hasCustomCapacity, setHasCustomCapacity] = useState(false);
  const [capacity, setCapacity] = useState('');
  const [branchName, setBranchName] = useState('All Branches');
  const [active, setActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const initKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !shift) {
      initKeyRef.current = null;
      return;
    }
    const key = String(shift.id ?? shift.name);
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    setName(shift.name);
    setStartTime(shift.startTime || '06:00');
    setEndTime(shift.endTime || '14:00');
    setMonthlyPrice(String(shift.monthlyPrice ?? 0));
    const initialCap = Number(shift.capacity);
    setHasCustomCapacity(initialCap > 0);
    setCapacity(initialCap > 0 ? String(initialCap) : '');
    setBranchName(shift.branchName || branches[0]?.name || 'All Branches');
    setActive(shift.active);
    setConfirmDiscard(false);
  }, [isOpen, shift, branches]);

  const isSameStartEnd = useMemo(() => {
    if (!startTime || !endTime) return false;
    const [sH = 0, sM = 0] = startTime.split(':').map(Number);
    const [eH = 0, eM = 0] = endTime.split(':').map(Number);
    return (eH * 60 + eM) === (sH * 60 + sM);
  }, [startTime, endTime]);

  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const [sH = 0, sM = 0] = startTime.split(':').map(Number);
    const [eH = 0, eM = 0] = endTime.split(':').map(Number);
    const diff = (eH * 60 + eM) - (sH * 60 + sM);
    if (diff === 0) return 0;
    return Math.round(((diff < 0 ? diff + 24 * 60 : diff) / 60) * 10) / 10;
  }, [startTime, endTime]);

  const isOvernight = useMemo(() => {
    if (!startTime || !endTime) return false;
    const [sH = 0, sM = 0] = startTime.split(':').map(Number);
    const [eH = 0, eM = 0] = endTime.split(':').map(Number);
    return (eH * 60 + eM) < (sH * 60 + sM);
  }, [startTime, endTime]);

  if (!isOpen || !shift) return null;

  const parsedMonthlyPrice = parseDecimalInput(monthlyPrice);
  const parsedCapacity = capacity === '' ? null : Number(capacity);
  const initialHasCustomCap = Number(shift.capacity) > 0;
  const isDirty = name !== shift.name || startTime !== (shift.startTime || '06:00') || endTime !== (shift.endTime || '14:00') || parsedMonthlyPrice !== Number(shift.monthlyPrice ?? 0) || hasCustomCapacity !== initialHasCustomCap || (hasCustomCapacity && parsedCapacity !== Number(shift.capacity)) || active !== shift.active;
  const requestClose = () => { if (!isSaving) { if (isDirty) setConfirmDiscard(true); else onClose(); } };
  const confirmClose = () => { setConfirmDiscard(false); onClose(); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSameStartEnd) {
      toast.error(getLabel('addModalSameTimeError', 'Start time and end time cannot be the same.'), { id: 'admin-shifts-edit-invalid' });
      const endInput = document.getElementById('edit-shift-end');
      if (endInput) endInput.focus();
      return;
    }
    if (name.trim().length < 2) {
      toast.error(getLabel('editModalNameError', 'Shift name must be at least 2 characters.'), { id: 'admin-shifts-edit-invalid' });
      const nameInput = document.getElementById('edit-shift-name');
      if (nameInput) nameInput.focus();
      return;
    }
    if (parsedMonthlyPrice === null || parsedMonthlyPrice < 0 || parsedMonthlyPrice > 1000000) {
      toast.error('Please enter a valid monthly fee between 0 and 1,000,000.', { id: 'admin-shifts-edit-invalid' });
      const feeInput = document.getElementById('edit-shift-fee');
      if (feeInput) feeInput.focus();
      return;
    }
    if (hasCustomCapacity && (parsedCapacity === null || !Number.isInteger(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 5000)) {
      toast.error('Please enter a custom slot limit between 1 and 5,000.', { id: 'admin-shifts-edit-invalid' });
      const capInput = document.getElementById('edit-shift-capacity');
      if (capInput) capInput.focus();
      return;
    }

    const updated: AdminShiftsShift = {
      ...shift,
      name: name.trim(),
      startTime,
      endTime,
      monthlyPrice: parsedMonthlyPrice,
      capacity: hasCustomCapacity && parsedCapacity !== null ? parsedCapacity : 0,
      branchName,
      active,
    };

    setIsSaving(true);
    try {
      const ok = await onSaveShift(updated);
      if (ok !== false) onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen && !isSaving) { if (confirmDiscard) setConfirmDiscard(false); else requestClose(); } }}>
      <DialogContent className="relative w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden p-0">
        {confirmDiscard ? (
          <div className="p-6 space-y-4">
            <DialogTitle className="text-base font-bold text-text-primary">{getLabel('discardChangesTitle', 'Discard unsaved changes?')}</DialogTitle>
            <p className="text-xs text-text-secondary">{getLabel('discardChangesDesc', 'You have modified this shift. Closing now will discard your unsaved edits.')}</p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button type="button" onClick={() => setConfirmDiscard(false)} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{getLabel('keepEditingBtn', 'Keep Editing')}</button>
              <button type="button" onClick={confirmClose} className="min-h-11 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{getLabel('discardChangesBtn', 'Discard Changes')}</button>
            </div>
          </div>
        ) : (
        <>
        <div className="flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
              <Clock size={20} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-text-primary tracking-tight">
                {getLabel('editModalTitle', 'Edit Study Shift & Pricing')}
              </DialogTitle>
              <p className="text-xs text-text-secondary">{getLabel('editModalSubtitle', 'Configure timetable hours, desk fee, and operational status')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label={getLabel('closeModalAria', 'Close modal')}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            title={getLabel('closeModalAria', 'Close modal')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="edit-shift-name" className="text-xs font-semibold text-text-secondary">
              {getLabel('editModalTitleLabel', 'Shift Title / Slot Name')}
            </label>
            <input
              id="edit-shift-name"
              maxLength={80}
              type="text"
              value={name}
              aria-invalid={name.trim().length < 2}
              onChange={(e) => setName(e.target.value)}
              placeholder={getLabel('editModalNamePlaceholder', 'e.g. Morning Shift (6 AM - 2 PM)')}
              className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-focus-ring"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="edit-shift-start" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Sun size={13} className="text-warning-text" aria-hidden="true" />
                <span>{getLabel('addModalStartTime', 'Start Time')}</span>
              </label>
              <input
                id="edit-shift-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="edit-shift-end" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Moon size={13} className="text-primary-text" aria-hidden="true" />
                <span>{getLabel('addModalEndTime', 'End Time')}</span>
              </label>
              <input
                id="edit-shift-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-highlight p-3 text-xs">
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-primary-text" aria-hidden="true" />
              <span className="text-text-secondary font-medium">
                {getLabel('editModalSlotDuration', 'Slot Duration:')} <strong className="text-text-primary">{formatShiftTime12h(startTime)} → {formatShiftTime12h(endTime)} ({t('hoursDurationLabel', { hours: durationHours })})</strong>
              </span>
            </div>
            {isOvernight && (
              <span className="inline-flex items-center gap-1 rounded-full border border-purple-text bg-purple-bg px-2 py-0.5 text-xs font-semibold text-purple-text">
                <Moon size={10} aria-hidden="true" /> {getLabel('editModalOvernightBadge', 'Crosses Midnight')}
              </span>
            )}
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="edit-shift-fee" className="text-xs font-semibold text-text-secondary flex items-center gap-1">
                <Banknote size={13} className="text-success-text" aria-hidden="true" />
                <span>{t('monthlyFeeLabel', { currency: currencySymbol })}</span>
              </label>
              <input id="edit-shift-fee" type="text" inputMode="decimal" value={monthlyPrice} onChange={(e) => setMonthlyPrice(sanitizeDecimalInput(e.target.value))} className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono" required />
            </div>
            <div className="rounded-xl border border-border bg-surface-highlight p-3 space-y-2.5">
              <label className="flex min-h-11 cursor-pointer items-start gap-2.5">
                <input id="edit-shift-custom-capacity-toggle" data-testid="admin_shifts_management-edit-custom-capacity-toggle" type="checkbox" checked={hasCustomCapacity} onChange={(e) => { const checked = e.target.checked; setHasCustomCapacity(checked); if (checked && (parsedCapacity === null || parsedCapacity <= 0)) setCapacity('30'); }} className="mt-1 h-4 w-4 accent-primary" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-text-primary">{getLabel('customCapacityToggle', 'Set custom slot limit (optional)')}</span>
                  <span className="block text-xs text-text-secondary">{getLabel('customCapacityHint', 'Unchecked = auto (uses this branch\'s physical seats)')}</span>
                </span>
              </label>
              {hasCustomCapacity && (
                <div className="space-y-1.5">
                  <label htmlFor="edit-shift-capacity" className="text-xs font-semibold text-text-secondary">{getLabel('customCapacityInputLabel', 'Custom Slot Limit')}</label>
                  <input id="edit-shift-capacity" data-testid="admin_shifts_management-edit-capacity-input" type="text" inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value.replace(/[^0-9]/g, ''))} className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono" required />
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="edit-shift-branch" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Building2 size={13} className="text-primary-text" aria-hidden="true" />
                <span>{getLabel('editModalBranchLabel', 'Applicable Branch')}</span>
              </label>
              <input
                id="edit-shift-branch"
                type="text"
                readOnly
                value={branchName}
                title={getLabel('editModalBranchReadonlyTitle', 'Branch cannot be changed after creation; create a new shift for another branch.')}
                className="w-full cursor-not-allowed rounded-xl border border-border bg-surface-highlight px-3.5 py-2.5 text-xs sm:text-sm text-text-secondary focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-shift-status" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Power size={13} className="text-text-secondary" aria-hidden="true" />
                <span>{getLabel('editModalStatusLabel', 'Active Status')}</span>
              </label>
              <select
                id="edit-shift-status"
                value={active ? 'true' : 'false'}
                onChange={(e) => setActive(e.target.value === 'true')}
                className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs sm:text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring"
              >
                <option value="true">{getLabel('editModalStatusActive', 'Active (Accepting Bookings)')}</option>
                <option value="false">{getLabel('editModalStatusInactive', 'Inactive (Suspended)')}</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={requestClose}
              className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer disabled:opacity-50"
            >
              <Save size={15} aria-hidden="true" />
              <span>{isSaving ? getLabel('editModalSavingBtn', 'Saving...') : getLabel('editModalSaveBtn', 'Save Changes')}</span>
            </button>
          </div>
        </form>
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default AdminShiftsManagementEditModal;
