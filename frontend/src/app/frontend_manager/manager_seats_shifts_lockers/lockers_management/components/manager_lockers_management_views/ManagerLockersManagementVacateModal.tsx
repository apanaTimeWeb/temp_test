'use client';

import type {
  ManagerLockerPolicy,
  ManagerLockersManagementSampleLocker as Locker,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { formatManagerLockerInr } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/utils/ManagerLockersManagementCurrency';
import { Key } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

interface ManagerLockersManagementVacateModalProps {
  freeTarget: Locker;
  dialogRef: React.Ref<HTMLDivElement>;
  policy?: ManagerLockerPolicy | null;
  keyStatus: 'returned' | 'lost';
  setKeyStatus: (val: 'returned' | 'lost') => void;
  remarks: string;
  setRemarks: (val: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export function ManagerLockersManagementVacateModal({
  freeTarget,
  dialogRef,
  policy = null,
  keyStatus,
  setKeyStatus,
  remarks,
  setRemarks,
  onClose,
  onConfirm,
}: ManagerLockersManagementVacateModalProps) {
  const tManagerUi = useTranslations('manager.manager_lockers.ui');
  const depositAmount =
    typeof freeTarget.heldDepositMinor === 'number' ? freeTarget.heldDepositMinor / 100 : null;
  const lostKeyFee = policy ? policy.lostKeyFeeMinor / 100 : null;
  const deduction = keyStatus === 'lost' ? (lostKeyFee ?? 0) : 0;
  const netRefund = depositAmount !== null ? Math.max(0, depositAmount - deduction) : null;

  return (
    <div className="ss-modal-overlay" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="ss-modal max-w-lg max-h-[92vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ss-locker-free-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 text-text-primary mb-1">
          <Key size={20} />
          <h2 id="ss-locker-free-title" className="ss-modal-title">
            {tManagerUi('vacate_and_clear_title')}
          </h2>
        </div>
        <p className="ss-modal-desc">
          Locker <strong>{freeTarget.lockerId}</strong> (Key Tag: <strong className="font-mono">{freeTarget.keyNumber?.trim() || '—'}</strong>) · Currently assigned to{' '}
          <strong>{freeTarget.assignedTo}</strong>
        </p>

        <div className="space-y-4 my-4">
          {/* Escrow deposit card */}
          <div className="flex items-center justify-between rounded-lg border border-border bg-card p-3 text-sm">
            <span className="text-text-secondary">{tManagerUi('security_deposit_held')}</span>
            <span className="font-bold text-text-primary">{depositAmount !== null ? formatManagerLockerInr(depositAmount, true) : 'Not configured'}</span>
          </div>

          {/* Physical Key inspection options */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
              {tManagerUi('key_status_label')}
            </label>

            <label
              className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer motion-safe:transition-colors ${
                keyStatus === 'returned'
                  ? 'border-primary bg-primary-subtle'
                  : 'border-border bg-card'
              }`}
            >
              <input id="lockersmanagementvacatemodal_keystatus_1"
                type="radio"
                name="keyStatus"
                value="returned"
                checked={keyStatus === 'returned'}
                onChange={() => setKeyStatus('returned')}
                className="mt-0.5 text-text-primary"
              />
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  {tManagerUi('key_returned_option')}
                </p>
                <p className="text-xs text-text-secondary">
                  Original physical locker key returned undamaged. Full deposit refundable.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer motion-safe:transition-colors ${
                keyStatus === 'lost'
                  ? 'border-danger bg-danger-bg'
                  : 'border-border bg-card'
              }`}
            >
              <input id="lockersmanagementvacatemodal_keystatus_2"
                type="radio"
                name="keyStatus"
                value="lost"
                checked={keyStatus === 'lost'}
                onChange={() => setKeyStatus('lost')}
                className="mt-0.5 text-danger-text"
              />
              <div>
                <p className="text-sm font-semibold text-danger-text">
                  {tManagerUi('key_lost_option')}
                </p>
                <p className="text-xs text-text-secondary">
                  {lostKeyFee !== null
                    ? `Lock must be re-keyed. ${formatManagerLockerInr(lostKeyFee)} penalty deducted from deposit.`
                    : 'Lock must be re-keyed. Configure lost-key fee in Admin locker policy.'}
                </p>
              </div>
            </label>
          </div>

          {/* Financial Calculation Box */}
          <div className="rounded-lg border border-border bg-surface-highlight p-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-text-secondary">
              <span>{tManagerUi('deduction_amount')}</span>
              <span className={keyStatus === 'lost' ? 'font-bold text-danger-text' : 'font-medium'}>
                {keyStatus === 'lost' && lostKeyFee === null ? 'Not configured' : `- ${formatManagerLockerInr(deduction, true)}`}
              </span>
            </div>
            <div className="flex justify-between font-bold text-sm text-text-primary pt-1.5 border-t border-border">
              <span>{tManagerUi('net_refund_payable')}</span>
              <span className="text-success-text">{netRefund !== null ? formatManagerLockerInr(netRefund, true) : 'Not configured'}</span>
            </div>
            {keyStatus === 'lost' && lostKeyFee === null && (
              <p className="pt-1 text-xs text-warning-text" role="alert">
                No Admin locker policy is configured for this branch, so ₹0 lost-key fine will be recorded unless you configure a policy first.
              </p>
            )}
            {keyStatus === 'lost' && depositAmount !== null && lostKeyFee !== null && lostKeyFee > depositAmount && (
              <p className="pt-1 text-xs text-danger-text" role="alert">
                Lost-key fine exceeds held deposit by {formatManagerLockerInr(lostKeyFee - depositAmount, true)}. The excess balance will be posted as a PENDING fine on the member account.
              </p>
            )}
            {depositAmount !== null && netRefund !== null && netRefund > 0 && (
              <p className="pt-1 text-xs text-warning-text">
                Vacating releases the locker and records any lost-key deduction. Complete the actual {formatManagerLockerInr(netRefund, true)} payout in Admin Finance → Refunds / Security Deposits before handing over cash.
              </p>
            )}
          </div>

          {/* Remarks */}
          <div>
            <label className="ss-label" htmlFor="clearance-remarks">
              {tManagerUi('clearance_remarks')}
            </label>
            <input
              maxLength={250}
              id="clearance-remarks"
              name="remarks"
              className="ss-input"
              placeholder={tManagerUi('clearance_remarks_placeholder')}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>
        </div>

        <div className="ss-modal-footer">
          <button type="button" className="ss-btn-ghost" onClick={onClose}>
            {tManagerUi('cancel')}
          </button>
          <button type="button" className="ss-btn-primary" onClick={onConfirm}>
            {tManagerUi('submit_vacate_and_refund')}
          </button>
        </div>
      </div>
    </div>
  );
}

