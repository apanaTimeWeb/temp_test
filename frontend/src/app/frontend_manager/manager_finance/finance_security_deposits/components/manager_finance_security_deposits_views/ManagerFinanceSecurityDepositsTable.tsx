'use client';

import { ManagerFinanceSecurityDepositsEmptyState } from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_empty_states/ManagerFinanceSecurityDepositsEmptyState';
import { formatDepositInr } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsHelpers';
import type { ManagerFinanceSecurityDepositsSampleDeposit } from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { Lock, Minus, Undo2 } from 'lucide-react';
import React from 'react';

const STATUS_BADGE: Record<string, string> = {
  held: 'fin-badge fin-badge--info',
  refunded: 'fin-badge fin-badge--success',
  forfeited: 'fin-badge fin-badge--danger',
};

export interface ManagerFinanceSecurityDepositsTableProps {
  filtered: ManagerFinanceSecurityDepositsSampleDeposit[];
  paginated: ManagerFinanceSecurityDepositsSampleDeposit[];
  formatCurrency: (n: number) => string;
  renderSortableHeader: (field: 'studentName' | 'depositAmount' | 'status' | 'collectedBy' | 'collectedDate' | 'deductionAmount' | 'refundedDate', label: string, align?: 'left' | 'right') => React.ReactNode;
  onOpenRefund: (d: ManagerFinanceSecurityDepositsSampleDeposit) => void;
  onOpenDeduct: (d: ManagerFinanceSecurityDepositsSampleDeposit) => void;
  startItem: number;
  endItem: number;
  totalRows: number;
  effectivePage: number;
  pageCount: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  labels: {
    student: string;
    depositInr: string;
    status: string;
    collectedBy: string;
    collectedDate: string;
    deductionInr: string;
    deductionReason: string;
    refundedDate: string;
    actions: string;
    noDeposits: string;
  };
  translateStatus: (s: string) => string;
}

export default function ManagerFinanceSecurityDepositsTable({
  filtered,
  paginated,
  formatCurrency,
  renderSortableHeader,
  onOpenRefund,
  onOpenDeduct,
  startItem,
  endItem,
  totalRows,
  effectivePage,
  pageCount,
  onPrevPage,
  onNextPage,
  labels,
  translateStatus,
}: ManagerFinanceSecurityDepositsTableProps) {
  return (
    <div className="w-full fin-card overflow-x-auto">
      <table className="w-full min-w-[760px]">
        <thead className="whitespace-nowrap">
          <tr className="fin-table-header-row bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
            {renderSortableHeader('studentName', labels.student, 'left')}
            {renderSortableHeader('depositAmount', labels.depositInr, 'right')}
            {renderSortableHeader('status', labels.status, 'left')}
            {renderSortableHeader('collectedBy', labels.collectedBy, 'left')}
            {renderSortableHeader('collectedDate', labels.collectedDate, 'left')}
            {renderSortableHeader('deductionAmount', labels.deductionInr, 'right')}
            <th scope="col" className="text-left py-3 px-4">{labels.deductionReason}</th>
            {renderSortableHeader('refundedDate', labels.refundedDate, 'left')}
            <th scope="col" className="text-right py-3 px-4">{labels.actions}</th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={9}>
                <ManagerFinanceSecurityDepositsEmptyState className="fin-empty-state">
                  <div className="fin-empty-state__icon"><Lock size={28} aria-hidden="true" /></div>
                  <p className="fin-empty-state__title">{labels.noDeposits}</p>
                </ManagerFinanceSecurityDepositsEmptyState>
              </td>
            </tr>
          ) : (
            paginated.map((d) => (
              <tr
                key={d.backendId ?? String(d.id)}
                className="fin-table-hover-row fin-table-row border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12"
              >
                <td className="py-2.5 px-3">
                  <div className="fin-cell-name font-semibold">{d.studentName}</div>
                  <div className="fin-cell-subtext font-mono">
                    {d.smartId}{d.seatCode ? ` • ${d.seatCode}` : ''}
                  </div>
                </td>
                <td className="py-3 px-4 text-right font-semibold fin-text-body">{formatDepositInr(d.depositAmount)}</td>
                <td className="py-3 px-4">
                  <span className={STATUS_BADGE[d.status] || 'fin-badge fin-badge--neutral'}>{translateStatus(d.status)}</span>
                </td>
                <td className="py-3 px-4 fin-text-body">{d.collectedBy}</td>
                <td className="py-3 px-4 fin-cell-subtext">{d.collectedDate}</td>
                <td className={`py-3 px-4 text-right font-medium ${d.deductionAmount > 0 ? 'fin-text-danger' : 'fin-text-muted'}`}>
                  {d.deductionAmount > 0 ? formatDepositInr(d.deductionAmount) : '—'}
                </td>
                <td className="py-3 px-4 fin-cell-subtext">{d.deductionReason || '—'}</td>
                <td className="py-3 px-4 fin-cell-subtext">{d.refundedDate || '—'}</td>
                <td className="py-3 px-4">
                  {d.status === 'held' && (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        data-testid={`refund-deposit-btn-${d.backendId ?? d.id}`}
                        onClick={() => onOpenRefund(d)}
                        className="fin-badge fin-badge--success min-h-11 px-3 cursor-pointer hover:opacity-90 flex items-center gap-1"
                        title="Process mandatory exit clearance and deposit return to student"
                      >
                        <Undo2 size={11} aria-hidden="true" /> Exit Clearance & Refund
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDeduct(d)}
                        className="fin-badge fin-badge--warning min-h-11 px-3 cursor-pointer hover:opacity-90 flex items-center gap-1"
                        title="Add penalty or damage deduction"
                      >
                        <Minus size={11} aria-hidden="true" /> Deduct
                      </button>
                    </div>
                  )}
                  {d.status === 'refunded' && (
                    <span className="fin-cell-subtext text-success-text font-medium">✓ Refunded {d.refundedDate}</span>
                  )}
                  {d.status === 'forfeited' && (
                    <span className="fin-cell-subtext text-danger-text font-medium">Forfeited</span>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs sm:text-sm text-text-secondary">
          <span className="text-xs text-center sm:text-left">
            Showing {startItem}–{endItem} of {totalRows} deposit records
          </span>
          <div className="flex items-center justify-center sm:justify-end gap-2 flex-wrap">
            <button
              type="button"
              disabled={effectivePage === 0}
              onClick={onPrevPage}
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            >
              Previous
            </button>
            <span className="text-xs px-1">
              Page {effectivePage + 1} of {pageCount}
            </span>
            <button
              type="button"
              disabled={effectivePage >= pageCount - 1}
              onClick={onNextPage}
              className="min-h-11 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

