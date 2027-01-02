'use client';

import type { ManagerMembersDirectoryRecord } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import {
  formatDirectoryInrRupees,
  getDepositSettlementFinanceUrl,
  type MemberDepositSettlementInfo,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryDepositSettlement';
import { ExternalLink, ShieldAlert, ShieldCheck } from 'lucide-react';

interface ManagerMembersDirectoryDepositClearanceCardProps {
  member: ManagerMembersDirectoryRecord;
  depositInfo: MemberDepositSettlementInfo;
  depositAction: 'refund_now' | 'leave_held';
  setDepositAction: (val: 'refund_now' | 'leave_held') => void;
}

export function ManagerMembersDirectoryDepositClearanceCard({
  member,
  depositInfo,
  depositAction,
  setDepositAction,
}: ManagerMembersDirectoryDepositClearanceCardProps) {
  if (!depositInfo.hasHeldDeposit) {
    return (
      <div className="p-3 rounded-xl bg-surface border border-border flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={16} className="text-success shrink-0" />
          <div>
            <span className="font-semibold text-primary-text block">Verify No-Dues & Deposit Clearance</span>
            <span className="text-xs text-text-secondary block">
              {depositInfo.status === 'Refunded'
                ? 'Security deposit is already refunded. Safe to graduate without outstanding financial dues.'
                : 'No active held security deposit on record.'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={getDepositSettlementFinanceUrl(member.name, member.phone)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-primary-text hover:underline"
            title="View Security Deposits ledger"
          >
            <span>Ledger</span>
            <ExternalLink size={10} />
          </a>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success-bg text-success-text border border-success">
            No Held Deposit
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3.5 rounded-xl bg-warning-bg border border-warning space-y-3" data-testid="held-deposit-clearance-box">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <ShieldAlert size={18} className="text-warning-text shrink-0 mt-0.5" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-warning-text">
                {`Active Security Deposit Held: ${formatDirectoryInrRupees(depositInfo.amount)}`}
              </span>
              <span className="px-1.5 py-0.5 rounded text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
                Pending Settlement
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              Student has an active refundable deposit on record. Settle or verify refund before closing account to prevent risk of unreturned dues.
            </p>
          </div>
        </div>
        <a
          href={getDepositSettlementFinanceUrl(member.name, member.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-warning-bg text-warning-text hover:opacity-90 border border-warning motion-safe:transition-colors shrink-0"
          title="Open Finance Security Deposits desk in new tab"
        >
          <span>Settle Deposit ↗</span>
          <ExternalLink size={12} />
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-warning text-xs">
        <label
          className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer motion-safe:transition-colors ${
            depositAction === 'refund_now' ? 'bg-warning-bg border-warning text-primary-text font-semibold' : 'bg-surface border-border text-text-secondary hover:bg-surface-hover'
          }`}
        >
          <input id="membersdirectorydepositclearancecard_depositaction_1" type="radio" name="depositAction" value="refund_now" checked={depositAction === 'refund_now'} onChange={() => setDepositAction('refund_now')} className="w-3.5 h-3.5 text-warning focus:ring-warning cursor-pointer" />
          <span>{`Mark Refunded Now (${formatDirectoryInrRupees(depositInfo.amount)})`}</span>
        </label>

        <label
          className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer motion-safe:transition-colors ${
            depositAction === 'leave_held' ? 'bg-warning-bg border-warning text-primary-text font-semibold' : 'bg-surface border-border text-text-secondary hover:bg-surface-hover'
          }`}
        >
          <input id="membersdirectorydepositclearancecard_depositaction_2" type="radio" name="depositAction" value="leave_held" checked={depositAction === 'leave_held'} onChange={() => setDepositAction('leave_held')} className="w-3.5 h-3.5 text-warning focus:ring-warning cursor-pointer" />
          <span>Keep Held (Settle Later in Alumni)</span>
        </label>
      </div>
    </div>
  );
}
