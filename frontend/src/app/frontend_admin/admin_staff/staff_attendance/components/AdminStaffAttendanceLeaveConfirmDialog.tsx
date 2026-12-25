'use client';

import type { StaffLeaveRequest } from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminStaffAttendanceLeaveConfirmDialogProps {
  pendingAction: { req: StaffLeaveRequest; action: 'APPROVE' | 'REJECT' } | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function AdminStaffAttendanceLeaveConfirmDialog({
  pendingAction,
  isSubmitting,
  onCancel,
  onConfirm,
}: AdminStaffAttendanceLeaveConfirmDialogProps) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const isApprove = pendingAction?.action === 'APPROVE';
  const hasKey = (key: string) => typeof t.has === 'function' && t.has(key);
  const titleText = isApprove
    ? (hasKey('LEAVE_CONFIRM_APPROVE_TITLE') ? t('LEAVE_CONFIRM_APPROVE_TITLE') : 'Approve Leave Request?')
    : (hasKey('LEAVE_CONFIRM_REJECT_TITLE') ? t('LEAVE_CONFIRM_REJECT_TITLE') : 'Reject Leave Request?');
  const descText = pendingAction
    ? (hasKey('LEAVE_CONFIRM_DESC')
      ? t('LEAVE_CONFIRM_DESC', {
        action: isApprove ? t('ACTION_APPROVE_LEAVE') : t('ACTION_REJECT_LEAVE'),
        name: pendingAction.req.staffName,
        start: pendingAction.req.startDate,
        end: pendingAction.req.endDate,
      })
      : `${isApprove ? t('ACTION_APPROVE_LEAVE') : t('ACTION_REJECT_LEAVE')} leave for ${pendingAction.req.staffName} (${pendingAction.req.startDate} to ${pendingAction.req.endDate})? This decision cannot be undone.`)
    : '';

  return (
    <Dialog open={pendingAction !== null} onOpenChange={(open) => { if (!open && !isSubmitting) onCancel(); }}>
      <DialogContent className="max-w-md space-y-4">
        <DialogHeader>
          <DialogTitle>{titleText}</DialogTitle>
          <DialogDescription>{descText}</DialogDescription>
        </DialogHeader>
        {pendingAction && (
          <div className="rounded-lg border border-border bg-surface p-3 text-xs space-y-1">
            <p className="font-semibold text-text-primary">{pendingAction.req.staffName} ({pendingAction.req.role})</p>
            <p className="text-text-secondary">{pendingAction.req.branchName} · {pendingAction.req.leaveType} · {t('DAYS_UNIT', { count: pendingAction.req.daysCount })}</p>
            <p className="text-text-secondary break-words">{pendingAction.req.reason}</p>
          </div>
        )}
        <DialogFooter className="gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="min-h-11 rounded-md border border-border bg-card px-4 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            {t('BTN_CANCEL')}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-4 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 ${
              isApprove ? 'bg-primary text-on-primary hover:bg-primary-hover' : 'bg-danger text-on-danger hover:opacity-90'
            }`}
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin" aria-hidden="true" />}
            <span>{isApprove ? t('ACTION_APPROVE_LEAVE') : t('ACTION_REJECT_LEAVE')}</span>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AdminStaffAttendanceLeaveConfirmDialog;
