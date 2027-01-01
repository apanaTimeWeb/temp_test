'use client';
// RESPONSIBILITY: Safe bulk soft-delete modal for removing accidentally created unoccupied lockers by range.

import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { AlertTriangle, Building2, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface AdminLockersMatrixBulkDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeleteRange: (payload: { branchId: string; prefix?: string; startNumber: number; endNumber: number; padWidth?: number }) => void;
  branches: ReadonlyArray<{ id: string; name: string; code?: string }>;
  defaultBranchId?: string;
  lockers: readonly AdminLockersLockerMatrixViewModel[];
  isSubmitting?: boolean;
}

export function AdminLockersMatrixBulkDeleteModal({
  isOpen,
  onClose,
  onDeleteRange,
  branches,
  defaultBranchId,
  lockers,
  isSubmitting = false,
}: AdminLockersMatrixBulkDeleteModalProps) {
  const t = useTranslations('ADMIN_LOCKERS');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const initialBranch = defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL' ? defaultBranchId : (branches[0]?.id ?? '');
  const [branchId, setBranchId] = useState(initialBranch);
  const [prefix, setPrefix] = useState('L-');
  const [startNumStr, setStartNumStr] = useState('1');
  const [endNumStr, setEndNumStr] = useState('20');
  const [confirmText, setConfirmText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setBranchId(defaultBranchId && defaultBranchId.toUpperCase() !== 'ALL' ? defaultBranchId : (branches[0]?.id ?? ''));
      setConfirmText('');
      setValidationError(null);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, defaultBranchId, branches]);

  const startNum = startNumStr.trim() === '' ? NaN : Number(startNumStr);
  const endNum = endNumStr.trim() === '' ? NaN : Number(endNumStr);
  const hasValidRange = Number.isInteger(startNum) && Number.isInteger(endNum) && startNum >= 1 && endNum >= startNum;
  const count = hasValidRange ? endNum - startNum + 1 : 0;
  const cleanPrefix = prefix.trim().toUpperCase();

  const prefixOptions = useMemo(() => {
    const set = new Set<string>(['L-']);
    for (const l of lockers) {
      if (l.branchId && branchId && l.branchId !== branchId) continue;
      const m = /^([^0-9]*)[0-9]+$/.exec(l.id.trim().toUpperCase());
      if (m) set.add(m[1] ?? '');
    }
    return Array.from(set).sort();
  }, [lockers, branchId]);

  const preview = useMemo(() => {
    if (!hasValidRange || count > 1000 || !branchId) return { freeCodes: [] as string[], protectedCodes: [] as string[] };
    const codeSet = new Set(Array.from({ length: count }, (_, i) => {
      const n = startNum + i;
      return `${cleanPrefix}${n < 100 ? String(n).padStart(2, '0') : String(n)}`.toUpperCase();
    }));
    const freeCodes: string[] = [];
    const protectedCodes: string[] = [];
    for (const l of lockers) {
      if (l.branchId && l.branchId !== branchId) continue;
      if (!codeSet.has(l.id.trim().toUpperCase())) continue;
      if (l.status === 'free') freeCodes.push(l.id);
      else protectedCodes.push(l.id);
    }
    return { freeCodes, protectedCodes };
  }, [hasValidRange, count, branchId, cleanPrefix, startNum, lockers]);

  const branchOptions: ComboboxOption[] = branches.map((b) => ({
    value: b.id,
    label: b.code ? `${b.name} (${b.code})` : b.name,
  }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchId || branchId.toUpperCase() === 'ALL') { setValidationError(tOr('lockerBulkDeleteErrBranch', 'Please select a target branch.')); return; }
    if (!hasValidRange) { setValidationError(tOr('lockerBulkDeleteErrRange', 'End number must be greater than or equal to start number (minimum 1).')); return; }
    if (count > 1000) { setValidationError(tOr('lockerBulkDeleteErrMax', 'Maximum 1000 lockers can be removed in a single batch.')); return; }
    if (confirmText.trim().toUpperCase() !== 'DELETE') { setValidationError(tOr('lockerBulkDeleteErrConfirm', 'Type DELETE to confirm bulk removal.')); return; }
    setValidationError(null);
    onDeleteRange({ branchId, prefix: cleanPrefix, startNumber: startNum, endNumber: endNum, padWidth: 2 });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen && !isSubmitting) onClose(); }}>
      <DialogContent className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-border bg-overlay shadow-dialog overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-danger bg-danger-bg text-danger-text">
              <Trash2 size={20} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-bold text-text-primary tracking-tight break-words">{tOr('lockerBulkDeleteModalTitle', 'Bulk Delete Lockers (From X to Y)')}</DialogTitle>
              <p className="text-xs text-text-secondary">{tOr('lockerBulkDeleteModalSubtitle', 'Safely removes only FREE unoccupied lockers; occupied lockers are skipped.')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={tOr('close', 'Close modal')} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {validationError && <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger-text">{validationError}</div>}

          <div>
            <label htmlFor="bulk-delete-locker-branch" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-1">
              <Building2 size={13} className="text-primary-text" aria-hidden="true" /> {tOr('lockerBulkDeleteBranch', 'Target Branch *')}
            </label>
            <SearchableCombobox id="bulk-delete-locker-branch" options={branchOptions} value={branchId} onChange={setBranchId} placeholder={tOr('lockerBulkDeleteBranchPh', 'Select branch...')} searchPlaceholder={tOr('lockerBulkDeleteBranchSearch', 'Search branch...')} clearable={false} countLabel="branches" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="bulk-delete-locker-prefix" className="text-xs font-semibold text-text-secondary block mb-1">{tOr('lockerBulkDeletePrefix', 'Prefix')}</label>
              <select id="bulk-delete-locker-prefix" value={prefix} onChange={(e) => { setPrefix(e.target.value); setValidationError(null); }} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs font-mono text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
                {prefixOptions.map((opt) => (
                  <option key={opt || '__NONE__'} value={opt}>{opt || 'No prefix (1, 2, 3...)'}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bulk-delete-locker-start" className="text-xs font-semibold text-text-secondary block mb-1">{tOr('lockerBulkDeleteFrom', 'From Number *')}</label>
              <input id="bulk-delete-locker-start" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={4} value={startNumStr} onChange={(e) => { setStartNumStr(e.target.value.replace(/\D/g, '').slice(0, 4)); setValidationError(null); }} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs font-mono text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
            <div>
              <label htmlFor="bulk-delete-locker-end" className="text-xs font-semibold text-text-secondary block mb-1">{tOr('lockerBulkDeleteTo', 'To Number *')}</label>
              <input id="bulk-delete-locker-end" type="text" inputMode="numeric" pattern="[0-9]*" maxLength={4} value={endNumStr} onChange={(e) => { setEndNumStr(e.target.value.replace(/\D/g, '').slice(0, 4)); setValidationError(null); }} className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs font-mono text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
            </div>
          </div>

          <div className="rounded-xl border border-warning bg-warning-bg p-3.5 text-xs space-y-1.5 text-warning-text">
            <p className="font-semibold flex items-center gap-1.5"><AlertTriangle size={14} aria-hidden="true" /> {tOr('lockerBulkDeletePreview', `Preview: ${preview.freeCodes.length} FREE locker(s) visible in loaded list`, { count: preview.freeCodes.length })}</p>
            {preview.protectedCodes.length > 0 && (
              <p className="text-xs">{tOr('lockerBulkDeleteSkipped', `${preview.protectedCodes.length} occupied/maintenance locker(s) will be safely skipped.`, { count: preview.protectedCodes.length })}</p>
            )}
            {preview.freeCodes.length === 0 && hasValidRange && (
              <p className="text-xs">{tOr('lockerBulkDeleteServerCheckNote', 'No matching FREE lockers in the currently loaded view; server will still verify the full branch range safely.')}</p>
            )}
          </div>

          <div>
            <label htmlFor="bulk-delete-locker-confirm" className="text-xs font-semibold text-text-secondary block mb-1">{tOr('lockerBulkDeleteConfirmLabel', 'Type DELETE to confirm *')}</label>
            <input id="bulk-delete-locker-confirm" data-testid="admin_lockers_matrix-bulk-delete-confirm" type="text" maxLength={16} value={confirmText} onChange={(e) => { setConfirmText(e.target.value); setValidationError(null); }} placeholder="DELETE" className="min-h-11 w-full rounded-xl border border-border bg-input px-3 py-1.5 text-xs font-mono uppercase text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
            <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{tOr('cancel', 'Cancel')}</button>
            <button type="submit" data-testid="admin_lockers_matrix-bulk-delete-submit" disabled={isSubmitting || !hasValidRange || count > 1000 || confirmText.trim().toUpperCase() !== 'DELETE'} className="min-h-11 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card cursor-pointer disabled:opacity-50">
              {isSubmitting ? tOr('lockerBulkDeleting', 'Deleting…') : tOr('lockerBulkDeleteSubmit', `Delete ${preview.freeCodes.length > 0 ? preview.freeCodes.length : count} Free Lockers`, { count: preview.freeCodes.length > 0 ? preview.freeCodes.length : count })}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
