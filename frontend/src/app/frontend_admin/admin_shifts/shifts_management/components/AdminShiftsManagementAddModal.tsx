'use client';

import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AdminShiftsManagementAddPreview, SHIFT_ADD_PRESETS } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementAddPreview';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { getAdminShiftsManagementCurrencySymbol } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementCurrency';
import { formatShiftTime12h } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementTime';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Banknote, Building2, CheckCircle2, Clock, Info, Moon, ShieldCheck, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

interface AdminShiftsManagementAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddShift: (shift: AdminShiftsShift) => void | boolean | Promise<void | boolean>;
  selectedBranchName?: string;
  submitError?: string | null;
  onClearSubmitError?: () => void;
}

function parseMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  const h = Number(parts[0] ?? 0);
  const m = Number(parts[1] ?? 0);
  return h * 60 + m;
}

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

export function AdminShiftsManagementAddModal({
  isOpen, onClose, onAddShift, selectedBranchName, submitError, onClearSubmitError,
}: AdminShiftsManagementAddModalProps) {
  const t = useTranslations('ADMIN_SHIFTS');
  const getLabel = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]) ? t(key as Parameters<typeof t>[0]) : fallback;
  const currencySymbol = getAdminShiftsManagementCurrencySymbol(useLocale());
  const { branches, selectedBranch } = useAdminBranch();
  const initialBranch = selectedBranch ?? branches[0];
  const [targetBranchId, setTargetBranchId] = useState<string>(initialBranch?.id ?? '');
  const [targetBranch, setTargetBranch] = useState(selectedBranchName || initialBranch?.name || 'All Branches');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('12:00');
  const [hasCustomCapacity, setHasCustomCapacity] = useState(false);
  const [capacity, setCapacity] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('700');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;
    const next = selectedBranch ?? branches[0];
    setTargetBranchId(next?.id ?? '');
    setTargetBranch(selectedBranchName || next?.name || 'All Branches');
    setConfirmDiscard(false);
    setFormError(null);
    onClearSubmitError?.();
  }, [isOpen, selectedBranch, selectedBranchName, branches, onClearSubmitError]);

  const isSameStartEnd = useMemo(
    () => Boolean(startTime && endTime && parseMinutes(startTime) === parseMinutes(endTime)),
    [startTime, endTime],
  );

  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const diff = parseMinutes(endTime) - parseMinutes(startTime);
    if (diff === 0) return 0;
    return Math.round(((diff < 0 ? diff + 1440 : diff) / 60) * 10) / 10;
  }, [startTime, endTime]);

  const isOvernight = useMemo(
    () => Boolean(startTime && endTime && parseMinutes(endTime) < parseMinutes(startTime)),
    [startTime, endTime],
  );

  const timelineSegments = useMemo(() => {
    if (!startTime || !endTime) return [];
    const sMin = parseMinutes(startTime);
    const eMin = parseMinutes(endTime);
    if (eMin === sMin) return [];
    if (eMin > sMin) return [{ left: (sMin / 1440) * 100, width: ((eMin - sMin) / 1440) * 100 }];
    return [
      { left: (sMin / 1440) * 100, width: ((1440 - sMin) / 1440) * 100 },
      { left: 0, width: (eMin / 1440) * 100 },
    ];
  }, [startTime, endTime]);

  const branchOptionsList = useMemo(() => (
    branches.length > 0
      ? branches.map((b) => ({
          id: b.id, value: b.name, title: b.name,
          subtitle: `${b.code}${b.city ? ` · ${b.city}` : ''}`,
        }))
      : [{ id: '', value: 'All Branches', title: 'All Branches', subtitle: 'Universal Shift Template' }]
  ), [branches]);

  const handleBranchSelect = (branchValue: string, branchId: string) => {
    setTargetBranch(branchValue);
    setTargetBranchId(branchId);
  };

  const handleApplyPreset = (preset: (typeof SHIFT_ADD_PRESETS)[number]) => {
    setName(preset.name); setStartTime(preset.start); setEndTime(preset.end); setMonthlyPrice(String(preset.price));
  };

  const parsedMonthlyPrice = parseDecimalInput(monthlyPrice);
  const parsedCapacity = capacity === '' ? null : Number(capacity);

  const isDirty =
    name.trim() !== '' ||
    startTime !== '06:00' ||
    endTime !== '12:00' ||
    hasCustomCapacity ||
    monthlyPrice !== '700';

  const resetForm = () => {
    setName(''); setStartTime('06:00'); setEndTime('12:00'); setHasCustomCapacity(false); setCapacity(''); setMonthlyPrice('700');
    setFormError(null); setConfirmDiscard(false);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    if (isDirty) setConfirmDiscard(true);
    else { onClose(); setFormError(null); }
  };

  const handleConfirmDiscard = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);
    onClearSubmitError?.();
    if (isSameStartEnd) {
      setFormError(getLabel('addModalSameTimeError', 'Start time and end time cannot be the same.'));
      const endInput = document.getElementById('shift-end-time');
      if (endInput) { endInput.setAttribute('aria-invalid', 'true'); endInput.focus(); }
      return;
    }
    if (name.trim().length < 2) {
      setFormError(getLabel('addModalNameError', 'Please enter a shift title (at least 2 characters).'));
      const shiftInput = document.getElementById('shift-name-input');
      if (shiftInput) {
        shiftInput.setAttribute('aria-invalid', 'true');
        shiftInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        shiftInput.focus({ preventScroll: true });
      }
      return;
    }
    if (parsedMonthlyPrice === null || parsedMonthlyPrice < 0 || parsedMonthlyPrice > 1000000) {
      setFormError('Please enter a valid monthly fee between 0 and 1,000,000.');
      const priceInput = document.getElementById('shift-monthly-price');
      if (priceInput) {
        priceInput.setAttribute('aria-invalid', 'true');
        priceInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        priceInput.focus({ preventScroll: true });
      }
      return;
    }
    if (hasCustomCapacity && (parsedCapacity === null || !Number.isInteger(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 5000)) {
      setFormError('Please enter a custom slot limit between 1 and 5,000.');
      const capInput = document.getElementById('shift-capacity');
      if (capInput) {
        capInput.setAttribute('aria-invalid', 'true');
        capInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        capInput.focus({ preventScroll: true });
      }
      return;
    }
    setIsSubmitting(true);
    try {
      const ok = await onAddShift({
        id: String(Date.now()), name: name.trim(), startTime, endTime, occupancy: 0,
        capacity: hasCustomCapacity && parsedCapacity !== null ? parsedCapacity : 0, active: true, branchName: targetBranch,
        ...(targetBranchId ? { branchId: targetBranchId } : {}),
        monthlyPrice: parsedMonthlyPrice,
      });
      if (ok !== false) {
        onClose();
        resetForm();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen && !isSubmitting) { if (confirmDiscard) setConfirmDiscard(false); else handleClose(); } }}>
      <DialogContent className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 sm:p-7 text-text-primary shadow-dialog">
        {confirmDiscard ? (
          <div className="space-y-4 py-2">
            <DialogTitle className="text-base font-bold text-text-primary">{getLabel('discardChangesTitle', 'Discard unsaved changes?')}</DialogTitle>
            <p className="text-xs text-text-secondary">{getLabel('discardAddChangesDesc', 'You have entered new shift details. Closing now will discard them.')}</p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <button type="button" onClick={() => setConfirmDiscard(false)} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{getLabel('keepEditingBtn', 'Keep Editing')}</button>
              <button type="button" onClick={handleConfirmDiscard} className="min-h-11 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{getLabel('discardChangesBtn', 'Discard Changes')}</button>
            </div>
          </div>
        ) : (
        <>
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                <ShieldCheck size={12} aria-hidden="true" /> {getLabel('addModalAuthorityBadge', 'Admin Authority Only')}
              </span>
              <span className="text-xs text-text-secondary">{getLabel('addModalArchBadge', 'Multi-Branch Architecture')}</span>
            </div>
            <DialogTitle className="text-xl font-bold tracking-tight text-text-primary mt-1">{getLabel('addModalTitle', 'Create Library Shift')}</DialogTitle>
            <p className="text-xs text-text-secondary mt-0.5">{getLabel('addModalSubtitleOptionalCap', 'Configure operating hours and monthly fee for your branches')}</p>
          </div>
          <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors" onClick={handleClose} aria-label={getLabel('close', 'Close')}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {(formError || submitError) && <p role="alert" data-testid="admin_shifts_management-add-error" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text font-semibold">{formError ?? submitError}</p>}

          <div className="rounded-xl border border-border bg-surface-highlight p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Building2 size={14} className="text-primary-text" aria-hidden="true" /> Step 1: Branch Scope &amp; Physical Desk Allocation
              </span>
              <span className="text-xs text-primary-text font-mono">1–5000 Desks</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {branchOptionsList.map((branchOpt) => (
                <button key={branchOpt.id || branchOpt.value} type="button" onClick={() => handleBranchSelect(branchOpt.value, branchOpt.id)} className={`flex flex-col text-start rounded-lg border p-3 min-w-0 motion-safe:transition-colors ${targetBranch === branchOpt.value ? 'border-border-focus bg-primary-subtle text-primary-text shadow-card' : 'border-border bg-card text-text-primary hover:bg-surface-hover'}`}>
                  <span className="text-xs font-bold leading-snug break-words">{branchOpt.title}</span>
                  <span className="text-xs text-text-secondary mt-0.5 break-words">{branchOpt.subtitle}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-text-secondary">
              <Info size={13} className="text-info-text shrink-0" aria-hidden="true" />
              <span><strong>{targetBranch}:</strong> Shift capacity configures the desk slot ceiling for this branch.</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">{getLabel('addModalPresetsLabel', 'Step 2: Quick Shift Presets (1-Click Autofill)')}</span>
              <span className="text-xs text-text-secondary">{getLabel('addModalPresetsSub', 'Auto-calibrated timings')}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SHIFT_ADD_PRESETS.map((p) => (
                <button key={p.name} type="button" onClick={() => handleApplyPreset(p)} className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-border-focus hover:text-text-primary motion-safe:transition-colors inline-flex items-center gap-1.5">
                  <span>{p.icon}</span><span>{p.name.split(' ')[0]}</span>
                  <span className="text-xs font-mono text-text-secondary">({formatShiftTime12h(p.start)}–{formatShiftTime12h(p.end)})</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="shift-name-input" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">{getLabel('addModalTitleLabel', 'Shift Title')} <span className="text-danger-text">*</span></label>
            <input maxLength={80} id="shift-name-input" type="text" required placeholder={getLabel('addModalNamePlaceholder', 'e.g. Morning Dedicated Slot / Evening Batch')} value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="shift-start-time" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center gap-1"><Clock size={12} className="text-info-text" aria-hidden="true" /> {getLabel('addModalStartTime', 'Start Time')}</label>
              <input id="shift-start-time" type="time" required value={startTime} onChange={(e) => { setStartTime(e.target.value); setFormError(null); onClearSubmitError?.(); }} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono" />
            </div>
            <div>
              <label htmlFor="shift-end-time" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1"><Clock size={12} className="text-info-text" aria-hidden="true" /> {getLabel('addModalEndTime', 'End Time')}</span>
                <span className={`text-xs font-mono font-bold ${isSameStartEnd ? 'text-danger-text' : 'text-primary-text'}`}>{isSameStartEnd ? 'Invalid (0h)' : `${durationHours}h slot`}</span>
              </label>
              <input id="shift-end-time" type="time" required aria-invalid={isSameStartEnd} aria-describedby={isSameStartEnd ? 'shift-end-time-error' : undefined} value={endTime} onChange={(e) => { setEndTime(e.target.value); setFormError(null); onClearSubmitError?.(); }} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring font-mono" />
            </div>
          </div>

          {isSameStartEnd && (
            <p id="shift-end-time-error" role="alert" className="rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text">
              {getLabel('addModalSameTimeError', 'Start time and end time cannot be the same.')}
            </p>
          )}

          {isOvernight && (
            <div className="flex items-center gap-2 rounded-lg border border-purple-text bg-purple-bg px-3 py-1.5 text-xs text-purple-text">
              <Moon size={14} className="shrink-0" aria-hidden="true" />
              <span>{getLabel('addModalOvernightDetected', 'Overnight Shift Detected:')} ({formatShiftTime12h(startTime)} → {formatShiftTime12h(endTime)})</span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label htmlFor="shift-monthly-price" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center gap-1">
                <Banknote size={12} className="text-success-text" aria-hidden="true" /> {t('baseMonthlyFeeLabel', { currency: currencySymbol })}
              </label>
              <input id="shift-monthly-price" type="text" inputMode="decimal" required value={monthlyPrice} onChange={(e) => { setMonthlyPrice(sanitizeDecimalInput(e.target.value)); setFormError(null); e.currentTarget.removeAttribute('aria-invalid'); }} placeholder="700" className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono" />
            </div>
            <div className="rounded-xl border border-border bg-surface-highlight p-3 space-y-2.5">
              <label className="flex min-h-11 cursor-pointer items-start gap-2.5">
                <input
                  id="shift-custom-capacity-toggle"
                  data-testid="admin_shifts_management-add-custom-capacity-toggle"
                  type="checkbox"
                  checked={hasCustomCapacity}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setHasCustomCapacity(checked);
                    if (checked && (parsedCapacity === null || parsedCapacity <= 0)) setCapacity('30');
                  }}
                  className="mt-1 h-4 w-4 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-text-primary">{getLabel('customCapacityToggle', 'Set custom slot limit (optional)')}</span>
                  <span className="block text-xs text-text-secondary">{getLabel('customCapacityHint', 'Unchecked = auto (uses this branch\'s physical seats)')}</span>
                </span>
              </label>
              {hasCustomCapacity && (
                <div>
                  <label htmlFor="shift-capacity" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center justify-between">
                    <span>{getLabel('customCapacityInputLabel', 'Custom Slot Limit')}</span><span className="text-xs font-mono">{getLabel('addModalCapacityMax', 'Max: 5000')}</span>
                  </label>
                  <input id="shift-capacity" data-testid="admin_shifts_management-add-capacity-input" type="text" inputMode="numeric" required value={capacity} onChange={(e) => { setCapacity(e.target.value.replace(/[^0-9]/g, '')); setFormError(null); e.currentTarget.removeAttribute('aria-invalid'); }} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono" />
                </div>
              )}
            </div>
          </div>

          <AdminShiftsManagementAddPreview
            name={name} startTime={startTime} endTime={endTime} durationHours={durationHours}
            monthlyPrice={parsedMonthlyPrice ?? 0} capacity={hasCustomCapacity && parsedCapacity !== null && Number.isFinite(parsedCapacity) ? parsedCapacity : 0} targetBranch={targetBranch}
            branchBadgeColor="border-info bg-info-bg text-info-text" timelineSegments={timelineSegments}
          />

          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <button type="button" disabled={isSubmitting} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors disabled:opacity-50" onClick={handleClose}>{t('cancel')}</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50">
              <CheckCircle2 size={15} aria-hidden="true" /> {isSubmitting ? 'Saving...' : getLabel('addModalCreateBtn', 'Create Shift')}
            </button>
          </div>
        </form>
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default AdminShiftsManagementAddModal;
