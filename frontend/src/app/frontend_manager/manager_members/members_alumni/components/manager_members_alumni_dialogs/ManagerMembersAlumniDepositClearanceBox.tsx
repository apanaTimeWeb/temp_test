'use client';

import type { MembersAlumniRow } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniComponentTypes';
import { formatAlumniInr, getDepositSettlementFinanceUrl } from '@/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniDepositSettlement';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface DepositClearanceProps {
  memberId?: string;
  depositAmount: number;
  pendingDuesAmount?: number;
  depositSettlementStatus: MembersAlumniRow['depositSettlementStatus'];
  onChangeSettlement: (val: MembersAlumniRow['depositSettlementStatus']) => void;
}

export function ManagerMembersAlumniDepositClearanceBox({
  memberId,
  depositAmount,
  pendingDuesAmount = 0,
  depositSettlementStatus,
  onChangeSettlement,
}: DepositClearanceProps) {
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  const hasPendingDues = pendingDuesAmount > 0;

  return (
    <div className="mt-2.5 p-3 rounded-xl bg-warning-bg border border-warning space-y-2.5" data-testid="alumni-held-deposit-box">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="flex items-start gap-2">
          <ShieldAlert size={16} className="text-warning-text shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-warning-text">{tManagerUi('deposit_held_title', { amount: formatAlumniInr(depositAmount) })}</span>
              <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-warning-bg text-warning-text border border-warning">{tManagerUi('deposit_pending_refund')}</span>
            </div>
            <p className="text-[11px] text-text-secondary mt-0.5">
              {tManagerUi('deposit_clearance_hint')}
            </p>
          </div>
        </div>
        <a
          href={getDepositSettlementFinanceUrl(memberId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-warning-bg text-warning-text hover:opacity-90 border border-warning motion-safe:transition-colors shrink-0"
          title={tManagerUi('open_security_deposits_title')}
        >
          <span>{tManagerUi('settle_deposit_label')}</span>
          <ExternalLink size={12} aria-hidden="true" />
        </a>
      </div>

      {hasPendingDues && (
        <p role="alert" className="rounded-lg border border-danger bg-danger-bg px-2.5 py-2 text-xs font-medium text-danger-text">
          {`Pending dues/fines of ${formatAlumniInr(pendingDuesAmount)} detected. Collect or settle dues in Finance before issuing a deposit refund.`}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4 pt-1.5 border-t border-warning text-xs">
        <label className={`flex min-h-11 items-center gap-1.5 font-medium ${hasPendingDues ? 'cursor-not-allowed opacity-50 text-text-secondary' : 'cursor-pointer text-text-primary'}`}>
          <input id="membersalumnidepositclearancebox_alumnidepositaction_1" type="radio" name="alumniDepositAction" value="Refunded" disabled={hasPendingDues} checked={depositSettlementStatus === 'Refunded'} onChange={() => onChangeSettlement('Refunded')} className="w-4 h-4 text-warning focus:ring-warning cursor-pointer disabled:cursor-not-allowed" />
          <span>{tManagerUi('refund_deposit_now_label', { amount: formatAlumniInr(depositAmount) })}</span>
        </label>
        <label className="flex min-h-11 items-center gap-1.5 cursor-pointer text-text-secondary hover:text-text-primary">
          <input id="membersalumnidepositclearancebox_alumnidepositaction_2" type="radio" name="alumniDepositAction" value="Held" checked={depositSettlementStatus === 'Held'} onChange={() => onChangeSettlement('Held')} className="w-4 h-4 text-warning focus:ring-warning cursor-pointer" />
          <span>{tManagerUi('keep_held_label')}</span>
        </label>
      </div>
    </div>
  );
}
