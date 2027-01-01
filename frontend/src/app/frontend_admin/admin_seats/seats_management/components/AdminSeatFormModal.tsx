'use client';

import type { AdminSeatShiftOption } from '@/app/frontend_admin/admin_seats/seats_management/api/admin_seats_management.api';
import { ADMIN_SEATS_MANAGEMENT_STATUS_OPTIONS } from '@/app/frontend_admin/admin_seats/seats_management/constants/AdminSeatsManagementConstants';
import type { Seat, SeatStatus } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';
import { ModalPortal } from '@/components/ui/ModalPortal';
import { formatTime12h } from '@/lib/format_time_12h';
import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';

interface BranchOption {
  readonly id: string;
  readonly name: string;
}

interface AdminSeatFormModalProps {
  open: boolean;
  editingSeat: Seat | null;
  branches: readonly BranchOption[];
  shifts: readonly AdminSeatShiftOption[];
  defaultBranchId: string;
  isSubmitting: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  onClose: () => void;
  onSubmit: (payload: {
    branchId: string;
    seatCode: string;
    zoneLabel: string;
    shiftId: string | null;
    status: SeatStatus;
    maintenanceNote: string;
  }) => Promise<void>;
}

export function AdminSeatFormModal({
  open,
  editingSeat,
  branches,
  shifts,
  defaultBranchId,
  isSubmitting,
  t,
  onClose,
  onSubmit,
}: AdminSeatFormModalProps) {
  const [branchId, setBranchId] = useState(defaultBranchId);
  const [seatCode, setSeatCode] = useState('');
  const [zoneLabel, setZoneLabel] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [status, setStatus] = useState<SeatStatus>('Working');
  const [maintenanceNote, setMaintenanceNote] = useState('');
  const [validationError, setValidationError] = useState('');
  const initKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      initKeyRef.current = null;
      return;
    }
    const key = editingSeat ? `edit:${editingSeat.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    setValidationError('');
    if (editingSeat) {
      setBranchId(editingSeat.branchId ?? defaultBranchId);
      setSeatCode(editingSeat.seatNo === '—' ? '' : editingSeat.seatNo);
      setZoneLabel(editingSeat.zoneLabel ?? '');
      setShiftId(editingSeat.shiftId ?? '');
      setStatus(editingSeat.status);
      setMaintenanceNote(editingSeat.maintenanceNote ?? '');
    } else {
      setBranchId(defaultBranchId || branches[0]?.id || '');
      setSeatCode('');
      setZoneLabel('');
      setShiftId('');
      setStatus('Working');
      setMaintenanceNote('');
    }
  }, [open, editingSeat, defaultBranchId, branches]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const isOccupied = Boolean(
    editingSeat &&
      (editingSeat.status === 'Occupied' ||
        (editingSeat.assignedTo && editingSeat.assignedTo !== '—' && editingSeat.assignedTo !== '-')),
  );

    const activeBranch = editingSeat?.branchId ?? branchId;
    const branchShifts = activeBranch ? shifts.filter((s) => s.branchId === activeBranch) : shifts;

    const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedCode = seatCode.trim();
    if (!trimmedCode) {
      setValidationError(t('seatNumberRequiredError'));
      return;
    }
    if (!editingSeat && !branchId) {
      setValidationError(t('branchRequiredError'));
      return;
    }
    setValidationError('');
    await onSubmit({
      branchId,
      seatCode: trimmedCode.toUpperCase(),
      zoneLabel: zoneLabel.trim(),
      shiftId: shiftId || null,
      status,
      maintenanceNote: maintenanceNote.trim(),
    });
  };

  return (
    <ModalPortal><div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-seat-form-title"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSubmitting) onClose(); }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 backdrop-blur-sm"
      data-testid="admin-seat-form-modal"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-overlay p-6 shadow-dialog">
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <h2 id="admin-seat-form-title" className="text-lg font-bold text-text-primary">
            {editingSeat ? t('editSeatTitle') : t('addSeatTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {!editingSeat && (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-text-secondary">{t('branch')}</span>
              <select id="adm-seat-form-modal-branch-id" name="adm-seat-form-modal-branch-id"
                value={branchId}
                onChange={(e) => { setBranchId(e.target.value); setShiftId(''); }}
                aria-label={t('branch')}
                className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value="">{t('branch')}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary">{t('seatNumber')}</span>
            <input id="adm-seat-form-modal-seat-code" name="adm-seat-form-modal-seat-code"
              type="text"
              maxLength={32}
              value={seatCode}
              readOnly={isOccupied}
              onChange={(e) => { if (!isOccupied) setSeatCode(e.target.value); }}
              placeholder="A-01"
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring read-only:opacity-60"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary">{t('zoneFloorLabel')}</span>
            <input id="adm-seat-form-modal-zone-label" name="adm-seat-form-modal-zone-label"
              type="text"
              maxLength={64}
              value={zoneLabel}
              onChange={(e) => setZoneLabel(e.target.value)}
              placeholder={t('zoneFloorPlaceholder')}
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary">{t('shiftOptionalLabel')}</span>
            <select id="adm-seat-form-modal-shift-id" name="adm-seat-form-modal-shift-id"
              value={shiftId}
              disabled={isOccupied}
              onChange={(e) => setShiftId(e.target.value)}
              aria-label={t('shiftOptionalLabel')}
              data-testid="admin-seat-form-shift"
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
            >
              <option value="">{t('noDefaultShift')}</option>
              {branchShifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {`${s.name} (${formatTime12h(s.startTime)}–${formatTime12h(s.endTime)})`}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary">{t('status')}</span>
            <select id="adm-seat-form-modal-field" name="adm-seat-form-modal-field"
              value={isOccupied ? 'Occupied' : status}
              disabled={isOccupied}
              onChange={(e) => setStatus(e.target.value as SeatStatus)}
              aria-label={t('status')}
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-60"
            >
              {isOccupied ? (
                <option value="Occupied">{t('statusOccupied')}</option>
              ) : (
                ADMIN_SEATS_MANAGEMENT_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary">{t('maintenanceNoteLabel')}</span>
            <input id="adm-seat-form-modal-maintenance-note" name="adm-seat-form-modal-maintenance-note"
              type="text"
              maxLength={255}
              value={maintenanceNote}
              onChange={(e) => setMaintenanceNote(e.target.value)}
              placeholder={t('maintenanceNotePlaceholder')}
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </label>

          {validationError && (
            <p role="alert" className="text-xs font-medium text-danger-text">
              {validationError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              data-testid="admin-seat-form-submit"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div></ModalPortal>
  );
}
