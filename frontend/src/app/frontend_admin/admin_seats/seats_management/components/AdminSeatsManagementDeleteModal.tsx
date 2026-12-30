'use client';
// RESPONSIBILITY: Confirmation dialog for soft-deleting an unassigned physical seat.

import { ModalPortal } from '@/components/ui/ModalPortal';
import type { Seat } from '@/app/frontend_admin/admin_seats/seats_management/types/AdminSeatsManagementComponentTypes';

interface AdminSeatsManagementDeleteModalProps {
  seat: Seat | null;
  isUpdating: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
  onCancel: () => void;
  onConfirm: (seat: Seat) => Promise<void>;
}

export function AdminSeatsManagementDeleteModal({
  seat,
  isUpdating,
  t,
  onCancel,
  onConfirm,
}: AdminSeatsManagementDeleteModalProps) {
  if (!seat) return null;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-seat-delete-title"
        className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 backdrop-blur-sm"
        data-testid="admin-seat-delete-modal"
      >
        <div className="w-full max-w-sm rounded-2xl border border-border bg-overlay p-6 shadow-dialog">
          <h2 id="admin-seat-delete-title" className="text-base font-bold text-text-primary">
            {t('deleteSeat')}
          </h2>
          <p className="mt-2 text-xs text-text-secondary">
            {t('deleteSeatConfirm', { seatNo: seat.seatNo })}
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              disabled={isUpdating}
              data-testid="admin-seat-delete-confirm"
              onClick={() => void onConfirm(seat)}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-95 disabled:opacity-50"
            >
              {t('confirm')}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
