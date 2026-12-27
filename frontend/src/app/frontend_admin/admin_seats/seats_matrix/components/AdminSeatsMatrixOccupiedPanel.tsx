'use client';

import type { AdminSeatMatrixSeatMatrixViewModel } from '@/app/frontend_admin/admin_seats/seats_matrix/types/AdminSeatsMatrixTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { CheckCircle2, Wrench } from 'lucide-react';
import { useState } from 'react';

interface AdminSeatsMatrixOccupiedPanelProps {
  selectedSeat: AdminSeatMatrixSeatMatrixViewModel;
  shiftOptions?: readonly string[];
  isMutating?: boolean;
  onClose: () => void;
  onVacate: () => void;
  onToggleMaintenance: (targetStatus: 'maintenance' | 'free') => void;
  onQuickShiftChange: (nextShift: string) => void;
}

export function AdminSeatsMatrixOccupiedPanel({
  selectedSeat,
  shiftOptions,
  isMutating = false,
  onClose,
  onVacate,
  onToggleMaintenance,
  onQuickShiftChange,
}: AdminSeatsMatrixOccupiedPanelProps) {
  const effectiveShiftOptions = shiftOptions && shiftOptions.length > 0 ? shiftOptions : [];
  const [confirmAction, setConfirmAction] = useState<'vacate' | 'maintenance' | null>(null);
  const selectValue = selectedSeat.shift || effectiveShiftOptions[0] || '';
  const allShiftChoices = selectValue && !effectiveShiftOptions.includes(selectValue)
    ? [selectValue, ...effectiveShiftOptions]
    : effectiveShiftOptions;

  if (selectedSeat.status === 'occupied' || selectedSeat.status === 'expiring') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-4">
          <div className="size-11 rounded-full bg-primary-subtle border border-border-focus text-primary-text flex items-center justify-center font-bold text-sm">
            {selectedSeat.student?.slice(0, 2).toUpperCase() || '—'}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-text-primary truncate">{selectedSeat.student || '—'}</h3>
            <p className="font-mono text-xs text-text-secondary mt-0.5">{selectedSeat.smartId || '—'}</p>
          </div>
          {selectedSeat.status === 'expiring' && (
            <span className="rounded-full bg-warning-bg border border-warning px-2.5 py-0.5 text-xs font-bold text-warning-text uppercase">
              Expiring Soon
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-border bg-surface-highlight p-3">
            <p className="text-xs font-semibold uppercase text-text-secondary">Branch</p>
            <p className="mt-1 font-semibold text-text-primary">{selectedSeat.branchName || '—'}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface-highlight p-3">
            <p className="text-xs font-semibold uppercase text-text-secondary">Shift Timing</p>
            <select
              aria-label="Shift Timing"
              disabled={isMutating}
              value={selectValue}
              onChange={(e) => onQuickShiftChange(e.target.value)}
              className="mt-1 rounded-lg border border-border bg-input px-2 py-0.5 text-xs font-semibold text-primary-text focus:outline-none disabled:opacity-50"
            >
              {allShiftChoices.map((sh) => (<option key={sh} value={sh}>{sh}</option>))}
            </select>
          </div>
          <div className="rounded-xl border border-border bg-surface-highlight p-3">
            <p className="text-xs font-semibold uppercase text-text-secondary">Mobile Phone</p>
            <p className="mt-1 font-mono font-semibold text-text-primary">{selectedSeat.phone || '—'}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface-highlight p-3">
            <p className="text-xs font-semibold uppercase text-text-secondary">Locker Assigned</p>
            <p className="mt-1 font-mono font-semibold text-text-primary">{selectedSeat.locker || '—'}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface-highlight p-3">
            <p className="text-xs font-semibold uppercase text-text-secondary">Plan</p>
            <p className="mt-1 font-semibold text-text-primary truncate">{selectedSeat.plan || '—'}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface-highlight p-3">
            <p className="text-xs font-semibold uppercase text-text-secondary">Expires</p>
            <p className="mt-1 font-semibold text-text-primary">{selectedSeat.expiry || '—'}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <button type="button" disabled={isMutating} onClick={() => setConfirmAction('vacate')} className="rounded-xl border border-danger bg-danger-bg px-3.5 py-2 text-xs font-semibold text-danger-text hover:opacity-90 motion-safe:transition-opacity disabled:opacity-50">
              Release Desk (Vacate)
            </button>
            <button type="button" disabled={isMutating} onClick={() => setConfirmAction('maintenance')} className="rounded-xl border border-warning bg-warning-bg px-3.5 py-2 text-xs font-semibold text-warning-text hover:opacity-90 motion-safe:transition-opacity disabled:opacity-50">
              Maintenance
            </button>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary">
            Close
          </button>
        </div>
        {confirmAction && (
          <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isMutating) setConfirmAction(null); }}>
            <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
              <DialogTitle className="text-lg font-bold text-text-primary">
                {confirmAction === 'vacate' ? 'Release Seat?' : 'Mark Seat Under Maintenance?'}
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm text-text-secondary">
                {confirmAction === 'vacate'
                  ? `This will unassign ${selectedSeat.student || 'the member'} from seat ${selectedSeat.id}.`
                  : 'Vacate the active member before placing this seat into maintenance.'}
              </DialogDescription>
              <DialogFooter className="mt-5 flex justify-end gap-3">
                <button type="button" onClick={() => setConfirmAction(null)} disabled={isMutating} className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isMutating}
                  data-testid="admin-seats-matrix-confirm-action-btn"
                  onClick={() => {
                    const action = confirmAction;
                    setConfirmAction(null);
                    if (action === 'vacate') onVacate();
                    else onToggleMaintenance('maintenance');
                  }}
                  className="min-h-11 rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90 disabled:opacity-50"
                >
                  {confirmAction === 'vacate' ? 'Release Seat' : 'Confirm Maintenance'}
                </button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    );
  }

  const isBroken = selectedSeat.hardwareStatus === 'BROKEN';

  return (
    <div className="space-y-4">
      <div className={`rounded-xl border p-4 space-y-2 ${isBroken ? 'border-danger bg-danger-bg' : 'border-warning bg-warning-bg'}`}>
        <div className={`flex items-center gap-2 font-bold text-xs uppercase tracking-wider ${isBroken ? 'text-danger-text' : 'text-warning-text'}`}>
          <Wrench size={16} aria-hidden="true" /> {isBroken ? 'Desk Marked Broken' : 'Desk Under Maintenance'}
        </div>
        <p className="text-xs text-text-primary leading-relaxed">
          {isBroken
            ? 'This desk is reported broken and requires repair or replacement. Students cannot book or sit at this desk until marked fixed.'
            : 'This desk is undergoing scheduled maintenance. Students cannot book or sit at this desk until maintenance is resolved.'}
        </p>
      </div>
      <div className="flex justify-end gap-2.5 pt-4 border-t border-border">
        <button type="button" onClick={onClose} className="rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary">
          Close
        </button>
        <button type="button" disabled={isMutating} onClick={() => onToggleMaintenance('free')} className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>Mark Fixed &amp; Available</span>
        </button>
      </div>
    </div>
  );
}
