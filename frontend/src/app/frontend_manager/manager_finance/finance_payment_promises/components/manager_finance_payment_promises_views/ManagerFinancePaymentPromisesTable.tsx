'use client';

import { ManagerFinancePaymentPromisesEmptyState } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_empty_states/ManagerFinancePaymentPromisesEmptyState';
import { ManagerFinancePaymentPromisesDesktopRowActions } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesDesktopRowActions';
import { ManagerFinancePaymentPromisesPagination } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesPagination';
import { MANAGER_FINANCE_PAYMENT_PROMISE_STATUS_BADGE } from '@/app/frontend_manager/manager_finance/finance_payment_promises/constants/ManagerFinancePaymentPromisesPaymentPromiseConstants';
import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { formatPromiseInr, getPromiseMajorUnits } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle, Edit3, Eye, IndianRupee, MessageCircle, PhoneCall } from 'lucide-react';

export type PromiseSortField = 'studentName' | 'promisedAmount' | 'expectedDate' | 'daysUntilDue' | 'status' | 'timesChanged';

export interface ManagerFinancePaymentPromisesTableProps {
  filtered: ManagerFinancePaymentPromisesPaymentPromiseSample[];
  paginated: ManagerFinancePaymentPromisesPaymentPromiseSample[];
  formatCurrency: (amount: number) => string;
  formatDate: (date: string) => string;
  sortField: PromiseSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: PromiseSortField) => void;
  onMarkPaid: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onCollectAmount?: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onWhatsAppPromise?: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onCallPromise?: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onOpenEdit: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  onOpenView: (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => void;
  startItem: number;
  endItem: number;
  totalRows: number;
  effectivePage: number;
  pageCount: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  labels: {
    student: string;
    promisedInr: string;
    expectedDate: string;
    daysUntilSinceDue: string;
    timesChanged: string;
    status: string;
    actions: string;
    noPromises: string;
    paidOn: string;
    daysOverdueCount: (count: number) => string;
    daysCount: (count: number) => string;
    translateStatus: (s: string) => string;
  };
}

export default function ManagerFinancePaymentPromisesTable({
  filtered,
  paginated,
  formatCurrency,
  formatDate,
  sortField,
  sortDirection,
  onToggleSort,
  onMarkPaid,
  onCollectAmount,
  onWhatsAppPromise,
  onCallPromise,
  onOpenEdit,
  onOpenView,
  startItem,
  endItem,
  totalRows,
  effectivePage,
  pageCount,
  onPrevPage,
  onNextPage,
  labels,
}: ManagerFinancePaymentPromisesTableProps) {
  const renderSortIndicator = (field: PromiseSortField) => {
    if (sortField !== field) {
      return <ArrowUpDown size={12} className="opacity-40 text-text-secondary" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={12} className="text-text-primary font-bold" />
    ) : (
      <ArrowDown size={12} className="text-text-primary font-bold" />
    );
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[950px] text-left border-collapse" role="table">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface-highlight text-xs font-semibold text-text-secondary">
              <th
                className="py-3 px-4 cursor-pointer hover:text-text-primary motion-safe:transition-colors select-none"
                onClick={() => onToggleSort('studentName')}
                role="columnheader"
              >
                <div className="flex items-center gap-1.5">
                  <span>{labels.student}</span>
                  {renderSortIndicator('studentName')}
                </div>
              </th>
              <th
                className="py-3 px-4 cursor-pointer hover:text-text-primary motion-safe:transition-colors select-none text-right"
                onClick={() => onToggleSort('promisedAmount')}
                role="columnheader"
              >
                <div className="flex items-center justify-end gap-1.5">
                  <span>{labels.promisedInr}</span>
                  {renderSortIndicator('promisedAmount')}
                </div>
              </th>
              <th
                className="py-3 px-4 cursor-pointer hover:text-text-primary motion-safe:transition-colors select-none"
                onClick={() => onToggleSort('expectedDate')}
                role="columnheader"
              >
                <div className="flex items-center gap-1.5">
                  <span>{labels.expectedDate}</span>
                  {renderSortIndicator('expectedDate')}
                </div>
              </th>
              <th
                className="py-3 px-4 cursor-pointer hover:text-text-primary motion-safe:transition-colors select-none"
                onClick={() => onToggleSort('daysUntilDue')}
                role="columnheader"
              >
                <div className="flex items-center gap-1.5">
                  <span>{labels.daysUntilSinceDue}</span>
                  {renderSortIndicator('daysUntilDue')}
                </div>
              </th>
              <th
                className="py-3 px-4 cursor-pointer hover:text-text-primary motion-safe:transition-colors select-none"
                onClick={() => onToggleSort('timesChanged')}
                role="columnheader"
              >
                <div className="flex items-center gap-1.5">
                  <span>{labels.timesChanged}</span>
                  {renderSortIndicator('timesChanged')}
                </div>
              </th>
              <th
                className="py-3 px-4 cursor-pointer hover:text-text-primary motion-safe:transition-colors select-none"
                onClick={() => onToggleSort('status')}
                role="columnheader"
              >
                <div className="flex items-center gap-1.5">
                  <span>{labels.status}</span>
                  {renderSortIndicator('status')}
                </div>
              </th>
              <th className="py-3 px-4 text-right" role="columnheader">{labels.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-0">
                  <ManagerFinancePaymentPromisesEmptyState>
                    {labels.noPromises}
                  </ManagerFinancePaymentPromisesEmptyState>
                </td>
              </tr>
            ) : (
              paginated.map((p) => (
                <tr key={p.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-text-primary">{p.studentName}</div>
                    <div className="text-micro font-mono text-text-secondary">{p.smartId}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-text-primary">
                    {formatCurrency(p.promisedAmount)}
                  </td>
                  <td className="py-3 px-4 font-mono text-text-secondary">
                    {formatDate(p.expectedDate)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={
                        p.daysUntilDue < 0
                          ? 'font-bold text-danger'
                          : p.daysUntilDue <= 2
                          ? 'font-semibold text-warning-text'
                          : 'text-text-secondary'
                      }
                    >
                      {p.daysUntilDue === 0
                        ? 'Due Today'
                        : p.daysUntilDue < 0
                        ? labels.daysOverdueCount(Math.abs(p.daysUntilDue))
                        : labels.daysCount(p.daysUntilDue)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {p.timesChanged >= 3 ? (
                      <span className="fin-badge fin-badge--danger">{p.timesChanged}x changed</span>
                    ) : p.timesChanged > 0 ? (
                      <span className="fin-badge fin-badge--warning">{p.timesChanged}x changed</span>
                    ) : (
                      <span className="fin-text-muted">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={MANAGER_FINANCE_PAYMENT_PROMISE_STATUS_BADGE[p.status] || 'fin-badge fin-badge--neutral'}>
                      {labels.translateStatus(p.status)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <ManagerFinancePaymentPromisesDesktopRowActions
                      promise={p}
                      paidOnLabel={labels.paidOn}
                      formatDate={formatDate}
                      onMarkPaid={onMarkPaid}
                      onCollectAmount={onCollectAmount}
                      onOpenEdit={onOpenEdit}
                      onOpenView={onOpenView}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ManagerFinancePaymentPromisesPagination
        startItem={startItem}
        endItem={endItem}
        totalRows={totalRows}
        effectivePage={effectivePage}
        pageCount={pageCount}
        onPrevPage={onPrevPage}
        onNextPage={onNextPage}
      />
    </div>
  );
}
