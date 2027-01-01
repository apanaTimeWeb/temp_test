'use client';
// RESPONSIBILITY: Bulk Generate consecutive lockers (From X to Y) modal for Admin Lockers Matrix.

import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { Building2, KeyRound, Layers, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface AdminLockersMatrixBulkGenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (payload: { branchId: string; prefix?: string; startNumber: number; endNumber: number; padWidth?: number; monthlyRentMinor?: number }) => void;
  branches: ReadonlyArray<{ id: string; name: string; code?: string }>;
  defaultBranchId?: string;
  existingLockerCodes: readonly string[];
  isSubmitting?: boolean;
}

export function AdminLockersMatrixBulkGenerateModal({
  isOpen,
  onClose,
  onGenerate,
  branches,
  defaultBranchId,
  existingLockerCodes,
  isSubmitting = false,
}: AdminLockersMatrixBulkGenerateModalProps) {
  const initialBranch =
    defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL'
      ? defaultBranchId
      : (branches[0]?.id ?? '');
  const [branchId, setBranchId] = useState(initialBranch);
  const [prefix, setPrefix] = useState('L-');
  const [startNumStr, setStartNumStr] = useState('1');
  const [endNumStr, setEndNumStr] = useState('20');
  const [monthlyRentStr, setMonthlyRentStr] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setBranchId(
        defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL'
          ? defaultBranchId
          : (branches[0]?.id ?? ''),
      );
      setValidationError(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, defaultBranchId, branches]);

  const startNum = startNumStr.trim() === '' ? NaN : Number(startNumStr);
  const endNum = endNumStr.trim() === '' ? NaN : Number(endNumStr);
  const hasValidRange = Number.isInteger(startNum) && Number.isInteger(endNum) && startNum >= 1 && endNum >= startNum;
  const count = hasValidRange ? endNum - startNum + 1 : 0;
  const cleanPrefix = prefix.trim().toUpperCase();
  const formatCode = (n: number) => {
    const padded = n < 100 ? String(n).padStart(2, '0') : String(n);
    return cleanPrefix ? `${cleanPrefix}${padded}` : padded;
  };
  const previewCodes = Array.from({ length: Math.min(6, count) }, (_, i) => formatCode(startNum + i));
  const branchOptions: ComboboxOption[] = branches.map((b) => ({
    value: b.id,
    label: b.code ? `${b.name} (${b.code})` : b.name,
  }));

  const existingSet = new Set(existingLockerCodes.map((c) => c.trim().toUpperCase()));
  const duplicateCount =
    count > 0 && count <= 1000
      ? Array.from({ length: count }, (_, i) => formatCode(startNum + i)).filter((c) => existingSet.has(c)).length
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId || branchId.toUpperCase() === 'ALL') {
      setValidationError('Please select a target branch before generating lockers.');
      return;
    }
    if (!hasValidRange) {
      setValidationError('End number must be greater than or equal to start number (minimum 1).');
      return;
    }
    if (count > 1000) {
      setValidationError('Maximum 1000 lockers can be generated in a single batch.');
      return;
    }
    if (duplicateCount === count) {
      setValidationError(`All ${count} locker codes (${formatCode(startNum)} – ${formatCode(endNum)}) already exist.`);
      return;
    }
    const rentMajor = monthlyRentStr.trim() === '' ? null : Number(monthlyRentStr);
    if (rentMajor !== null && (!Number.isFinite(rentMajor) || rentMajor < 0)) {
      setValidationError('Enter a valid non-negative monthly locker rent.');
      return;
    }
    setValidationError(null);
    onGenerate({
      branchId,
      prefix: cleanPrefix,
      startNumber: startNum,
      endNumber: endNum,
      padWidth: 2,
      ...(rentMajor !== null ? { monthlyRentMinor: Math.round(rentMajor * 100) } : {}),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-focus bg-primary-subtle text-primary-text">
              <Layers size={20} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-text-primary tracking-tight">
                Bulk Generate Lockers (From X to Y)
              </DialogTitle>
              <p className="text-xs text-text-secondary">
                Create consecutive physical lockers in a single request (up to 1000 per batch, respects plan limit)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {validationError && (
            <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger-text">
              {validationError}
            </div>
          )}

          <div>
            <label htmlFor="bulk-locker-branch" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-1.5">
              <Building2 size={13} className="text-primary-text" aria-hidden="true" />
              <span>Target Branch *</span>
            </label>
            <SearchableCombobox
              id="bulk-locker-branch"
              options={branchOptions}
              value={branchId}
              onChange={(val) => { setBranchId(val); setValidationError(null); }}
              placeholder="Select target branch..."
              searchPlaceholder="Search branch..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-text-secondary font-medium">Quick Presets:</span>
            {[
              { label: 'L-01 to L-20', p: 'L-', s: 1, e: 20 },
              { label: 'L-01 to L-50', p: 'L-', s: 1, e: 50 },
              { label: 'A-01 to A-30', p: 'A-', s: 1, e: 30 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setPrefix(preset.p);
                  setStartNumStr(String(preset.s));
                  setEndNumStr(String(preset.e));
                  setValidationError(null);
                }}
                className="rounded-lg border border-border bg-surface-highlight px-2.5 py-1 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="bulk-locker-prefix" className="text-xs font-semibold text-text-secondary block mb-1">
                Locker Prefix
              </label>
              <input
                id="bulk-locker-prefix"
                maxLength={16}
                type="text"
                value={prefix}
                onChange={(e) => { setPrefix(e.target.value); setValidationError(null); }}
                placeholder="e.g. L-"
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs font-mono uppercase text-text-primary focus:border-border-focus focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="bulk-locker-start" className="text-xs font-semibold text-text-secondary block mb-1">
                From Number *
              </label>
              <input
                id="bulk-locker-start"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                required
                value={startNumStr}
                onChange={(e) => { setStartNumStr(e.target.value.replace(/\D/g, '').slice(0, 4)); setValidationError(null); }}
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
              />
            </div>
            <div>
              <label htmlFor="bulk-locker-end" className="text-xs font-semibold text-text-secondary block mb-1">
                To Number *
              </label>
              <input
                id="bulk-locker-end"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                required
                value={endNumStr}
                onChange={(e) => { setEndNumStr(e.target.value.replace(/\D/g, '').slice(0, 4)); setValidationError(null); }}
                className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="bulk-locker-rent" className="text-xs font-semibold text-text-secondary block mb-1">
              Monthly Rent per Locker (₹, Optional — falls back to branch policy)
            </label>
            <input
              id="bulk-locker-rent"
              data-testid="admin_lockers_matrix-bulk-rent-input"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={monthlyRentStr}
              onChange={(e) => { setMonthlyRentStr(e.target.value); setValidationError(null); }}
              placeholder="e.g. 200"
              className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs text-text-primary focus:border-border-focus focus:outline-none font-mono"
            />
          </div>

          <div className="rounded-xl border border-border bg-surface-highlight p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-text-secondary flex items-center gap-1.5">
                <KeyRound size={13} className="text-primary-text" aria-hidden="true" />
                Preview ({count} total{duplicateCount > 0 ? `, ${duplicateCount} already exist & will skip` : ''})
              </span>
              {count > 0 && (
                <span className="font-mono text-xs text-primary-text font-semibold">
                  {formatCode(startNum)} → {formatCode(endNum)}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {previewCodes.map((c) => (
                <span key={c} className="rounded-lg border border-border bg-card px-2 py-0.5 text-xs font-mono text-text-primary">
                  {c}
                </span>
              ))}
              {count > 6 && (
                <span className="rounded-lg border border-border bg-card px-2 py-0.5 text-xs font-mono text-text-secondary">
                  ... up to {formatCode(endNum)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || count === 0}
              className="min-h-11 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover shadow-card cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Generating…' : `Generate ${Math.max(0, count - duplicateCount)} Lockers`}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
