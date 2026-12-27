'use client';

import { ManagerFinanceAutoSuspendEmptyState } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_empty_states/ManagerFinanceAutoSuspendEmptyState';
import type { ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { ArrowDown, ArrowUp, ArrowUpDown, Ban, MessageCircle, QrCode, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

export type SuspendSortField = 'studentName' | 'seat' | 'shift' | 'daysOverdue' | 'suspendedSince';

export interface ManagerFinanceAutoSuspendTableProps {
  filtered: SuspendedStudent[];
  paginated: SuspendedStudent[];
  searchQuery: string;
  totalRows: number;
  startItem: number;
  endItem: number;
  pageSize: number;
  effectivePage: number;
  pageCount: number;
  sortField: SuspendSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: SuspendSortField) => void;
  onPageSizeChange: (size: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onSendReminder: (student: SuspendedStudent) => void;
  onRestoreStudent: (student: SuspendedStudent) => void;
  onSuspendStudent?: (student: SuspendedStudent) => void;
  isMutating?: boolean;
  onTestKioskScan?: (student: SuspendedStudent) => void;
  remindedStudents?: Record<string, string>;
  shiftLabels: Record<string, string>;
  labels: {
    student: string;
    seat: string;
    shift: string;
    lastPaymentDate: string;
    daysOverdue: string;
    suspendedSince: string;
    actions: string;
    noStudents: string;
    sendReminder: string;
    daysSuffix: string;
  };
}

export default function ManagerFinanceAutoSuspendTable({
  filtered,
  paginated,
  searchQuery,
  totalRows,
  startItem,
  endItem,
  pageSize,
  effectivePage,
  pageCount,
  sortField,
  sortDirection,
  onToggleSort,
  onPageSizeChange,
  onPrevPage,
  onNextPage,
  onSendReminder,
  onRestoreStudent,
  onSuspendStudent,
  isMutating = false,
  onTestKioskScan,
  remindedStudents = {},
  shiftLabels,
  labels,
}: ManagerFinanceAutoSuspendTableProps) {
  const tManagerUi = useTranslations('manager.manager_auto_suspend.ui');
  const pageSizeSelectId = useId();

  const renderSortableHeader = (field: SuspendSortField, label: string) => {
    const isActive = sortField === field;
    const nextDir = isActive && sortDirection === 'asc' ? tManagerUi('sort_descending') : tManagerUi('sort_ascending');
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className="text-left py-3 px-4"
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className="group inline-flex items-center gap-1.5 min-h-11 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 cursor-pointer"
          aria-label={tManagerUi('sort_by_column', { column: label, direction: nextDir })}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <>
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
              {renderSortableHeader('studentName', labels.student)}
              {renderSortableHeader('seat', labels.seat)}
              {renderSortableHeader('shift', labels.shift)}
              <th scope="col" className="text-left py-3 px-4">
                {labels.lastPaymentDate}
              </th>
              {renderSortableHeader('daysOverdue', labels.daysOverdue)}
              {renderSortableHeader('suspendedSince', labels.suspendedSince)}
              <th scope="col" className="text-right py-3 px-4">
                {labels.actions}
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <ManagerFinanceAutoSuspendEmptyState className="fin-empty-state">
                    <div className="fin-empty-state__icon" aria-hidden="true">
                      🔓
                    </div>
                    <p className="fin-empty-state__title">
                      {searchQuery ? tManagerUi('no_matching_suspended_students') : labels.noStudents}
                    </p>
                  </ManagerFinanceAutoSuspendEmptyState>
                </td>
              </tr>
            ) : (
              paginated.map((s) => {
                const rowKey = s.backendId ?? String(s.id);
                return (
                <tr key={rowKey} className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-14 motion-safe:transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-text-primary text-sm">{s.studentName}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border border-border ${!s.status || s.status === 'SUSPENDED' ? 'bg-danger-bg text-danger-text' : 'bg-warning-bg text-warning-text'}`}>
                        {tManagerUi(!s.status || s.status === 'SUSPENDED' ? 'status_suspended' : 'status_at_risk_due')}
                      </span>
                      {s.hasActivePaymentPromise && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border" title={tManagerUi('payment_promise_active_hint')}>
                          {tManagerUi('badge_payment_promise')}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-text-secondary font-mono">{s.smartId}</div>
                    {s.reason && (
                      <div className="mt-0.5 text-xs text-text-secondary">
                        {s.reason}
                        {typeof s.dueFeeMinor === 'number' && s.dueFeeMinor > 0
                          ? ` • ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(s.dueFeeMinor / 100)}`
                          : ''}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium text-text-primary text-sm">{s.seat}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-surface-highlight border border-border text-text-secondary">
                      {shiftLabels[s.shift] ?? s.shift}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-text-secondary">{s.lastPaymentDate || '—'}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-danger-bg text-danger-text border border-border">
                      {s.daysOverdue}
                      {labels.daysSuffix}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-text-secondary">{s.status === 'SUSPENDED' ? (s.suspendedSince || '—') : 'Not suspended'}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      {onTestKioskScan && (
                        <button
                          type="button"
                          data-testid={`test-gate-btn-${rowKey}`}
                          onClick={() => onTestKioskScan(s)}
                          className="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg border border-border bg-danger-bg text-danger-text text-xs font-semibold motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          title={tManagerUi('title_test_gate_scan', { name: s.studentName })}
                        >
                          <QrCode size={13} aria-hidden="true" />
                          <span>{tManagerUi('btn_test_gate')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSendReminder(s)}
                        className="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg border border-border bg-success-bg text-success-text text-xs font-semibold motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        title={
                          remindedStudents[rowKey]
                            ? tManagerUi('title_wa_reminded_at', { time: remindedStudents[rowKey] })
                            : tManagerUi('title_send_wa_to', { name: s.studentName })
                        }
                      >
                        <MessageCircle size={13} className="fin-wa-accent" aria-hidden="true" />
                        <span>{remindedStudents[rowKey] ? tManagerUi('btn_reminded') : tManagerUi('whatsapp')}</span>
                      </button>
                      {onSuspendStudent && s.status && s.status !== 'SUSPENDED' ? (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => onSuspendStudent(s)}
                          className="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg border border-border bg-danger-bg hover:bg-danger hover:text-on-danger text-danger-text text-xs font-semibold motion-safe:transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          title={s.hasActivePaymentPromise ? tManagerUi('payment_promise_active_hint') : tManagerUi('title_suspend_student', { name: s.studentName })}
                        >
                          <Ban size={13} aria-hidden="true" />
                          <span>{tManagerUi('btn_suspend')}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => onRestoreStudent(s)}
                          className="inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-lg border border-border bg-success-bg hover:bg-success hover:text-on-success text-success-text text-xs font-semibold motion-safe:transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          title={tManagerUi('title_restore_student', { name: s.studentName })}
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                          <span>{tManagerUi('btn_restore')}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalRows > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-text-secondary">
          <span className="text-xs sm:text-sm text-center sm:text-left">
            {tManagerUi('pagination_showing', { start: startItem, end: endItem, total: totalRows })}
          </span>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <label htmlFor={pageSizeSelectId} className="text-xs text-text-secondary whitespace-nowrap">
                {tManagerUi('rows_per_page')}
              </label>
              <select
                id={pageSizeSelectId}
                name="rowsPerPage"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="min-h-11 rounded border border-border bg-input px-2 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="mgr-btn-ghost mgr-btn-sm" disabled={effectivePage <= 0} onClick={onPrevPage}>
                {tManagerUi('previous_page')}
              </button>
              <span className="text-xs text-text-secondary px-1 whitespace-nowrap">
                {tManagerUi('page_of', { page: effectivePage + 1, total: pageCount })}
              </span>
              <button type="button" className="mgr-btn-ghost mgr-btn-sm" disabled={effectivePage >= pageCount - 1} onClick={onNextPage}>
                {tManagerUi('next_page')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
