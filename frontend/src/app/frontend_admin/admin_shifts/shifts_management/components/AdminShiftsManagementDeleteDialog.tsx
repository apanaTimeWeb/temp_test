'use client';
// RESPONSIBILITY: Confirmation dialog for soft-deleting a library operating shift.

import type { AdminShiftsShift } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';

interface AdminShiftsManagementDeleteDialogProps {
  shift: AdminShiftsShift | null;
  t: (key: string, values?: Record<string, string | number>) => string;
  onCancel: () => void;
  onConfirm: (shiftId: string) => void;
}

export function AdminShiftsManagementDeleteDialog({
  shift,
  t,
  onCancel,
  onConfirm,
}: AdminShiftsManagementDeleteDialogProps) {
  return (
    <Dialog open={Boolean(shift)} onOpenChange={(open) => { if (!open) onCancel(); }}>
      <DialogContent className="space-y-4 rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog max-w-md">
        <DialogTitle className="text-base font-bold text-text-primary">{t('deleteShiftDialogTitle')}</DialogTitle>
        <DialogDescription className="text-xs text-text-secondary">
          {shift && shift.occupancy > 0
            ? t('deleteShiftOccupiedWarning', { count: shift.occupancy })
            : t('deleteShiftDialogPrompt', { name: shift?.name ?? '' })}
        </DialogDescription>
        <DialogFooter className="flex justify-end gap-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            disabled={Boolean(shift && shift.occupancy > 0)}
            title={shift && shift.occupancy > 0 ? t('deleteShiftOccupiedWarning', { count: shift.occupancy }) : undefined}
            onClick={() => { if (shift && shift.occupancy === 0) onConfirm(shift.id); }}
            className="inline-flex min-h-11 items-center rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger shadow-card hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {t('deleteConfirmBtn')}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
