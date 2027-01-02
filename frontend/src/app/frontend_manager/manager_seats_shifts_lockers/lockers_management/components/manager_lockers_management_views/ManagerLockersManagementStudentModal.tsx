'use client';

import { MANAGER_LOCKERS_MANAGEMENT_ROUTES } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.url_config';
import type {
  ManagerLockerPolicy,
  ManagerLockersManagementSampleLocker as Locker,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { isLockerDateExpired } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementFormatting';
import { formatManagerLockerInr } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCurrency';
import { AlertTriangle, ArrowRight, Calendar, DoorClosed, Key, KeyRound, ShieldCheck, User, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type React from 'react';

export interface ManagerLockersManagementStudentModalProps {
  locker: Locker | null;
  policy?: ManagerLockerPolicy | null;
  dialogRef?: React.Ref<HTMLDivElement>;
  onClose: () => void;
  onVacate: (locker: Locker) => void;
  onReportLostKey?: (locker: Locker) => void;
  onMarkAvailable?: (locker: Locker) => void;
}

export function ManagerLockersManagementStudentModal({
  locker,
  policy = null,
  dialogRef,
  onClose,
  onVacate,
  onReportLostKey,
  onMarkAvailable,
}: ManagerLockersManagementStudentModalProps) {
  const router = useRouter();
  if (!locker) return null;
  const depositAmount = typeof locker.heldDepositMinor === 'number' ? locker.heldDepositMinor / 100 : null;

  const isOccupied = locker.status === 'Occupied' || locker.status === 'Expired';
  const isMaintenance = locker.status === 'Maintenance';
  const isPlanExpired = Boolean(isOccupied && isLockerDateExpired(locker.expiryDate));
  const keyTag = locker.keyNumber?.trim() || '—';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="locker-student-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 motion-safe:animate-in fade-in-50 zoom-in-95 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center">
              <DoorClosed size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="locker-student-modal-title" className="text-base font-bold text-text-primary">
                  Locker #{locker.lockerId}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    isPlanExpired
                      ? 'bg-warning-bg text-warning-text border border-warning'
                      : isOccupied
                      ? 'bg-danger-bg text-danger-text'
                      : locker.status === 'Free'
                      ? 'bg-success-subtle text-success-text'
                      : 'bg-warning-subtle text-warning-text'
                  }`}
                >
                  {isPlanExpired ? 'Plan Expired' : locker.status}
                </span>
              </div>
              <p className="text-xs text-text-secondary">
                {isOccupied ? 'Currently Allocated Student Details' : 'Locker Allocation Status'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary p-1.5 rounded-lg hover:bg-surface-hover motion-safe:transition-colors"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Plan Overdue Warning */}
        {isPlanExpired && (
          <div className="p-3 rounded-xl bg-warning-bg border border-warning text-warning-text text-xs flex items-start gap-2.5">
            <AlertTriangle size={16} className="text-warning-text shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Student Seat Plan Ended without Key Return</p>
              <p className="text-xs text-warning-text mt-0.5">
                Seat plan expired on <strong>{locker.expiryDate}</strong>. Physical key <strong>{keyTag}</strong> has not been handed over.
              </p>
            </div>
          </div>
        )}

        {/* Student Details Card */}
        {isOccupied ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-surface border border-border">
              <div className="w-11 h-11 rounded-full bg-primary-subtle text-text-primary flex items-center justify-center font-bold text-base shrink-0">
                {locker.assignedTo ? locker.assignedTo.charAt(0).toUpperCase() : 'S'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-text-primary truncate">{locker.assignedTo}</div>
                <div className="text-xs text-text-secondary font-mono">
                  Smart ID: {locker.studentId && locker.studentId !== '—' ? locker.studentId : '—'}
                </div>
              </div>
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface border border-border space-y-1">
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Calendar size={13} />
                  <span>Assigned Date</span>
                </div>
                <div className="font-semibold text-text-primary">{locker.assignedSince || '—'}</div>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border space-y-1">
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Key size={13} />
                  <span>Physical Key Tag</span>
                </div>
                <div className="font-semibold font-mono text-text-primary">{keyTag}</div>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border space-y-1">
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <ShieldCheck size={13} />
                  <span>Held Security Deposit</span>
                </div>
                <div className="font-semibold text-success-text">
                  {depositAmount !== null ? formatManagerLockerInr(depositAmount, true) : '—'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-border space-y-1">
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <User size={13} />
                  <span>Seat Plan Tenure</span>
                </div>
                <div className={`font-semibold ${isPlanExpired ? 'text-warning-text' : 'text-text-primary'}`}>
                  {locker.expiryDate || '—'}
                </div>
              </div>
            </div>

            {/* Lost key report indicator if already flagged */}
            {locker.lostKeyReported && (
              <div className="p-2.5 rounded-xl bg-danger-bg border border-danger text-danger-text text-xs flex items-center justify-between">
                <span>🚨 Lost Key Fine Recorded:</span>
                <strong className="font-mono">
                  {locker.lostKeyFine && locker.lostKeyFine > 0 ? `${formatManagerLockerInr(locker.lostKeyFine, true)} Penalty` : 'Recorded'}
                </strong>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
              {onReportLostKey && (
                <button
                  type="button"
                  data-testid="manager-student-modal-report-lost-key-btn"
                  onClick={() => {
                    onClose();
                    onReportLostKey(locker);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-danger text-danger-text hover:bg-danger-bg motion-safe:transition-colors cursor-pointer"
                  title="Report Lost Key & Apply Fine"
                >
                  <KeyRound size={13} />
                  <span>Lost Key Fine</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  const smartId = locker.studentId && locker.studentId !== '—' ? locker.studentId.trim() : '';
                  router.push(
                    smartId
                      ? MANAGER_LOCKERS_MANAGEMENT_ROUTES.STUDENTS_FILTER_BY_SMART_ID(smartId)
                      : MANAGER_LOCKERS_MANAGEMENT_ROUTES.STUDENTS_FILTER,
                  );
                }}
                className="mgr-btn-outline text-xs flex-1 flex items-center justify-center gap-1.5 py-2"
              >
                <span>Directory</span>
                <ArrowRight size={13} />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onVacate(locker);
                }}
                className="mgr-btn-danger text-xs flex items-center justify-center gap-1.5 py-2 px-3.5"
              >
                Vacate
              </button>
            </div>
          </div>
        ) : (
          <div className="py-6 text-center space-y-4">
            <p className="text-xs text-text-secondary">
              This locker is currently {locker.status.toLowerCase()} and has no active student assignment.
            </p>
            <div className="flex items-center justify-center gap-2.5">
              {isMaintenance && onMarkAvailable && (
                <button
                  type="button"
                  data-testid="manager-locker-mark-available-btn"
                  onClick={() => {
                    onClose();
                    onMarkAvailable(locker);
                  }}
                  className="mgr-btn-primary text-xs min-h-11 py-2 px-4 cursor-pointer"
                >
                  Mark Available (Free)
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="mgr-btn-outline text-xs min-h-11 py-2 px-4 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

