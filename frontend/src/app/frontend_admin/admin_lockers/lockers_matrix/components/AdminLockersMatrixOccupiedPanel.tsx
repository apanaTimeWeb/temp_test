'use client';

import type { AdminLockersLockerMatrixViewModel } from '@/app/frontend_admin/admin_lockers/lockers_matrix/types/AdminLockersMatrixTypes';
import { formatAdminLockersMatrixCurrency } from '@/app/frontend_admin/admin_lockers/lockers_matrix/utils/formatAdminLockersMatrixCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { displayValue } from '@/lib/display_value';
import { CheckCircle2, User, Wallet, Wrench, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

interface AdminLockersMatrixOccupiedPanelProps {
  locker: AdminLockersLockerMatrixViewModel;
  monthlyRent?: number;
  onClose: () => void;
  onVacate?: () => void;
  onSetMaintenance?: (isMaintenance: boolean) => void;
}

export function AdminLockersMatrixOccupiedPanel({
  locker,
  monthlyRent = 200,
  onClose,
  onVacate,
  onSetMaintenance,
}: AdminLockersMatrixOccupiedPanelProps) {
  const t = useTranslations('ADMIN_LOCKERS');
  const locale = useLocale();
  const [confirmAction, setConfirmAction] = useState<'vacate' | 'maintenance' | null>(null);
  if (locker.status === 'maintenance') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-warning bg-warning-bg p-4 text-warning-text space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Wrench size={16} aria-hidden="true" />
            <span>Locker #{locker.id} Under Maintenance</span>
          </div>
          <p className="text-xs opacity-90">
            Key lock mechanism or door hinge inspection logged. Physical unit is blocked from student allocation until repaired.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            {t('close')}
          </button>
          <button
            type="button"
            onClick={() => onSetMaintenance?.(false)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            Mark Repaired &amp; Available
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-3.5">
        <div className="rounded-xl border border-border-focus bg-primary-subtle p-3 text-primary-text shrink-0">
          <User size={22} aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-sm text-text-primary truncate">{displayValue(locker.student, 'Assigned Student')}</h4>
          <p className="font-mono text-xs text-primary-text mt-0.5">ID: {displayValue(locker.smartId, '—')}</p>
        </div>
        <div className="text-end">
          <span className="inline-flex items-center gap-1 rounded-md border border-success bg-success-bg px-2 py-0.5 text-xs font-bold text-success-text">
            <Wallet size={11} aria-hidden="true" /> {t('lockerMonthlyRateBadge', { amount: formatAdminLockersMatrixCurrency(monthlyRent, locale) })}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="rounded-xl border border-border bg-surface-highlight p-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Contact Phone</span>
          <p className="mt-1 font-mono font-medium text-text-primary">{locker.phone ? (locker.phone.replace(/\D/g, '').length >= 4 ? `••••••${locker.phone.replace(/\D/g, '').slice(-4)}` : locker.phone) : '—'}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface-highlight p-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Library Shift</span>
          <p className="mt-1 font-medium text-text-primary">{displayValue(locker.shift, '—')}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface-highlight p-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Allotted By</span>
          <p className="mt-1 font-medium text-text-secondary">{displayValue(locker.allottedByManager, '—')}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface-highlight p-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">Key Tag &amp; Expiry</span>
          <p className="mt-1 font-mono text-success-text font-semibold">{displayValue(locker.keyNumber ? `${locker.keyNumber} · ${locker.expiry ?? 'Active'}` : locker.expiry, '—')}</p>
        </div>
      </div>

      {locker.lostKeyReported && (
        <div className="rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text flex items-center justify-between">
          <span>Lost Key Reported</span>
          <span className="font-mono">{formatAdminLockersMatrixCurrency(locker.lostKeyFine ?? 0, locale)}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 mt-2">
        <button
          type="button"
          onClick={() => setConfirmAction('maintenance')}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-warning bg-warning-bg px-3 py-2 text-xs font-semibold text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity cursor-pointer"
        >
          <Wrench size={13} aria-hidden="true" />
          Mark Maintenance
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
          >
            {t('close')}
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction('vacate')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger bg-danger-bg px-4 py-2 text-xs font-bold text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity shadow-card cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
            Release Locker (Vacate)
          </button>
        </div>
      </div>
      {confirmAction && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen) setConfirmAction(null); }}>
          <DialogContent className="relative w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-dialog">
            <DialogTitle className="text-lg font-bold text-text-primary">
              {confirmAction === 'vacate' ? `Release Locker #${locker.id}?` : `Mark Locker #${locker.id} Maintenance?`}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-text-secondary">
              {confirmAction === 'vacate'
                ? 'This will unassign the member from this locker. Any recorded lost-key fine remains preserved until explicitly settled.'
                : 'Release the active member before marking an occupied locker for maintenance.'}
            </DialogDescription>
            <DialogFooter className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmAction(null)} className="min-h-11 rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover">
                Cancel
              </button>
              <button
                type="button"
                data-testid="admin-lockers-matrix-confirm-action-btn"
                onClick={() => {
                  const action = confirmAction;
                  setConfirmAction(null);
                  if (action === 'vacate') onVacate?.();
                  else onSetMaintenance?.(true);
                }}
                className="min-h-11 rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:opacity-90"
              >
                {confirmAction === 'vacate' ? 'Release Locker' : 'Confirm'}
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
