'use client';

import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { AdminShiftsManagementAddPreview, SHIFT_ADD_PRESETS, SHIFT_BRANCH_METADATA } from '@/app/frontend_admin/admin_shifts/shifts_management/components/AdminShiftsManagementAddPreview';
import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import { getAdminShiftsManagementCurrencySymbol } from '@/app/frontend_admin/admin_shifts/shifts_management/utils/formatAdminShiftsManagementCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AlertTriangle, Building2, CheckCircle2, Clock, IndianRupee, Info, Moon, ShieldCheck, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

interface AdminShiftsManagementAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddShift: (shift: AdminShiftsShift) => void;
  selectedBranchName?: string;
}

function parseMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  const h = Number(parts[0] ?? 0);
  const m = Number(parts[1] ?? 0);
  return h * 60 + m;
}

export function AdminShiftsManagementAddModal({
  isOpen, onClose, onAddShift, selectedBranchName,
}: AdminShiftsManagementAddModalProps) {
  const t = useTranslations('ADMIN_SHIFTS');
  const currencySymbol = getAdminShiftsManagementCurrencySymbol(useLocale());
  const { branches, selectedBranch } = useAdminBranch();
  const initialBranch = selectedBranch ?? branches[0];
  const [targetBranchId, setTargetBranchId] = useState<string>(initialBranch?.id ?? '');
  const [targetBranch, setTargetBranch] = useState(selectedBranchName || initialBranch?.name || 'All Branches');
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('12:00');
  const [capacity, setCapacity] = useState(() => SHIFT_BRANCH_METADATA[selectedBranchName || 'All Branches']?.deskCount ?? 24);
  const [monthlyPrice, setMonthlyPrice] = useState(700);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const next = selectedBranch ?? branches[0];
      setTargetBranchId(next?.id ?? '');
      setTargetBranch(selectedBranchName || next?.name || 'All Branches');
    }
  }, [isOpen, selectedBranch, selectedBranchName, branches]);

  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    let diff = parseMinutes(endTime) - parseMinutes(startTime);
    if (diff <= 0) diff += 1440;
    return Math.round((diff / 60) * 10) / 10;
  }, [startTime, endTime]);

  const isOvernight = useMemo(
    () => Boolean(startTime && endTime && parseMinutes(endTime) <= parseMinutes(startTime)),
    [startTime, endTime],
  );

  const fallbackMeta = SHIFT_BRANCH_METADATA['All Branches'] ?? {
    deskCount: 24, maxDesksText: '24 Physical Desks', timingText: '24/7', badgeColor: 'border-info bg-info-bg text-info-text',
  };
  const branchMeta = SHIFT_BRANCH_METADATA[targetBranch] ?? fallbackMeta;
  const exceedsCapacity = targetBranch !== 'All Branches' && capacity > branchMeta.deskCount;

  const timelineSegments = useMemo(() => {
    if (!startTime || !endTime) return [];
    const sMin = parseMinutes(startTime);
    const eMin = parseMinutes(endTime);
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
          subtitle: `${b.code} · ${SHIFT_BRANCH_METADATA[b.name]?.deskCount ?? 24} Desks`,
        }))
      : [{ id: '', value: 'All Branches', title: 'All Branches', subtitle: 'Universal Shift Template' }]
  ), [branches]);

  const handleBranchSelect = (branchValue: string, branchId: string) => {
    setTargetBranch(branchValue);
    setTargetBranchId(branchId);
    const meta = SHIFT_BRANCH_METADATA[branchValue];
    if (meta && capacity > meta.deskCount) setCapacity(meta.deskCount);
  };

  const handleApplyPreset = (preset: (typeof SHIFT_ADD_PRESETS)[number]) => {
    setName(preset.name); setStartTime(preset.start); setEndTime(preset.end); setMonthlyPrice(preset.price);
    const meta = SHIFT_BRANCH_METADATA[targetBranch];
    setCapacity(meta ? Math.min(preset.capacity, meta.deskCount) : preset.capacity);
  };

  const handleClose = () => { onClose(); setFormError(null); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFormError('Please enter a shift title (at least 2 characters).');
      const shiftInput = document.getElementById('shift-name-input');
      if (shiftInput) {
        shiftInput.setAttribute('aria-invalid', 'true');
        shiftInput.scrollIntoView?.({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        shiftInput.focus({ preventScroll: true });
      }
      return;
    }
    onAddShift({
      id: String(Date.now()), name: name.trim(), startTime, endTime, occupancy: 0,
      capacity: Math.min(5000, Math.max(1, Number(capacity) || 24)), active: true, branchName: targetBranch,
      ...(targetBranchId ? { branchId: targetBranchId } : {}),
      monthlyPrice: Math.max(0, Number(monthlyPrice) || 0),
    });
    onClose();
    setName(''); setStartTime('06:00'); setEndTime('12:00'); setCapacity(24); setMonthlyPrice(700); setFormError(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) handleClose(); }}>
      <DialogContent className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-6 sm:p-7 text-text-primary shadow-dialog">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                <ShieldCheck size={12} aria-hidden="true" /> Admin Authority Only
              </span>
              <span className="text-xs text-text-secondary">Multi-Branch Architecture</span>
            </div>
            <DialogTitle className="text-xl font-bold tracking-tight text-text-primary mt-1">Create Library Shift</DialogTitle>
            <p className="text-xs text-text-secondary mt-0.5">Configure operating hours, physical desk capacity, and pricing for your branches</p>
          </div>
          <button type="button" className="rounded-xl p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors" onClick={handleClose} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {formError && <p role="alert" className="rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text font-semibold">{formError}</p>}

          <div className="rounded-xl border border-border bg-surface-highlight p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Building2 size={14} className="text-primary-text" aria-hidden="true" /> Step 1: Branch Scope &amp; Physical Desk Allocation
              </span>
              <span className="text-xs text-primary-text font-mono">{branchMeta.maxDesksText}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {branchOptionsList.map((branchOpt) => (
                <button key={branchOpt.id || branchOpt.value} type="button" onClick={() => handleBranchSelect(branchOpt.value, branchOpt.id)} className={`flex flex-col text-left rounded-lg border p-2.5 motion-safe:transition-colors ${targetBranch === branchOpt.value ? 'border-border-focus bg-primary-subtle text-primary-text shadow-card' : 'border-border bg-card text-text-primary hover:bg-surface-hover'}`}>
                  <span className="text-xs font-bold leading-tight">{branchOpt.title}</span>
                  <span className="text-xs text-text-secondary mt-0.5">{branchOpt.subtitle}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-text-secondary">
              <Info size={13} className="text-info-text shrink-0" aria-hidden="true" />
              <span><strong>{targetBranch}:</strong> {branchMeta.timingText}.{targetBranch !== 'All Branches' && ` Maximum physical seating: ${branchMeta.deskCount} desks.`}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Step 2: Quick Shift Presets (1-Click Autofill)</span>
              <span className="text-xs text-text-secondary">Auto-calibrated timings</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SHIFT_ADD_PRESETS.map((p) => (
                <button key={p.name} type="button" onClick={() => handleApplyPreset(p)} className="rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-text-secondary hover:border-border-focus hover:text-text-primary motion-safe:transition-colors inline-flex items-center gap-1.5">
                  <span>{p.icon}</span><span>{p.name.split(' ')[0]}</span>
                  <span className="text-xs font-mono text-text-secondary">({p.start}–{p.end})</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="shift-name-input" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">Shift Title <span className="text-danger-text">*</span></label>
            <input maxLength={80} id="shift-name-input" type="text" required placeholder="e.g. Morning Dedicated Slot / Evening Batch" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="shift-start-time" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center gap-1"><Clock size={12} className="text-info-text" aria-hidden="true" /> Start Time</label>
              <input id="shift-start-time" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono" />
            </div>
            <div>
              <label htmlFor="shift-end-time" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1"><Clock size={12} className="text-info-text" aria-hidden="true" /> End Time</span>
                <span className="text-xs text-primary-text font-mono font-bold">{durationHours}h slot</span>
              </label>
              <input id="shift-end-time" type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono" />
            </div>
          </div>

          {isOvernight && (
            <div className="flex items-center gap-2 rounded-lg border border-purple-text bg-purple-bg px-3 py-1.5 text-xs text-purple-text">
              <Moon size={14} className="shrink-0" aria-hidden="true" />
              <span><strong>Overnight Shift Detected:</strong> This slot spans past midnight into the next calendar day ({startTime} ➜ {endTime}).</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="shift-capacity" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center justify-between">
                <span>Desk Capacity</span><span className="text-xs font-mono">Max: {branchMeta.deskCount}</span>
              </label>
              <input id="shift-capacity" type="number" min="1" max="5000" required value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono" />
            </div>
            <div>
              <label htmlFor="shift-monthly-price" className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center gap-1">
                <IndianRupee size={12} className="text-success-text" aria-hidden="true" /> {t('baseMonthlyFeeLabel', { currency: currencySymbol })}
              </label>
              <input id="shift-monthly-price" type="number" min="0" step="50" required value={monthlyPrice} onChange={(e) => setMonthlyPrice(Number(e.target.value))} placeholder="700" className="w-full rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono" />
            </div>
          </div>

          {exceedsCapacity && (
            <div className="flex items-center gap-2 rounded-lg border border-warning bg-warning-bg px-3 py-2 text-xs text-warning-text">
              <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
              <span><strong>Physical Desk Advisory:</strong> {targetBranch} only has {branchMeta.deskCount} physical desks. Setting capacity to {capacity} requires floating desks or dual-seat sharing.</span>
            </div>
          )}

          <AdminShiftsManagementAddPreview
            name={name} startTime={startTime} endTime={endTime} durationHours={durationHours}
            monthlyPrice={monthlyPrice} capacity={capacity} targetBranch={targetBranch}
            branchBadgeColor={branchMeta.badgeColor} timelineSegments={timelineSegments}
          />

          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <button type="button" className="rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary motion-safe:transition-colors" onClick={handleClose}>Cancel</button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
              <CheckCircle2 size={15} aria-hidden="true" /> Create Shift
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AdminShiftsManagementAddModal;
