'use client';

import { ManagerFinanceAutoSuspendEmptyState } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_empty_states/ManagerFinanceAutoSuspendEmptyState';
import type { ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { ArrowDown,ArrowUp,ArrowUpDown,Ban,MessageCircle,QrCode,RotateCcw } from 'lucide-react';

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
  remindedStudents?: Record<number, string>;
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
  const renderSortableHeader = (field: SuspendSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className="text-left py-3 px-4"
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className="group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1"
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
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
      <table className="w-full min-w-[850px]">
        <thead className="whitespace-nowrap">
          <tr className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
            {renderSortableHeader('studentName', labels.student)}
            {renderSortableHeader('seat', labels.seat)}
            {renderSortableHeader('shift', labels.shift)}
            <th className="text-left py-3 px-4">{labels.lastPaymentDate}</th>
            {renderSortableHeader('daysOverdue', labels.daysOverdue)}
            {renderSortableHeader('suspendedSince', labels.suspendedSince)}
            <th className="text-right py-3 px-4">{labels.actions}</th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={7}>
                <ManagerFinanceAutoSuspendEmptyState className="fin-empty-state">
                  <div className="fin-empty-state__icon">🔓</div>
                  <p className="fin-empty-state__title">
                    {searchQuery ? 'No suspended students matching the search query.' : labels.noStudents}
                  </p>
                </ManagerFinanceAutoSuspendEmptyState>
              </td>
            </tr>
          ) : (
            paginated.map((s) => (
              <tr key={s.id} className="border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-14 motion-safe:transition-colors">
                <td className="py-3 px-4">
                  <div className="font-semibold text-text-primary text-sm">{s.studentName}</div>
                  <div className="text-xs text-text-secondary font-mono">{s.smartId}</div>
                </td>
                <td className="py-3 px-4 font-medium text-text-primary text-sm">{s.seat}</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-surface border border-border text-text-secondary">
                    {shiftLabels[s.shift] ?? s.shift}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs text-text-secondary">{s.lastPaymentDate || '—'}</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-danger-bg text-danger border border-danger">
                    {s.daysOverdue}{labels.daysSuffix}
                  </span>
                </td>
                <td className="py-3 px-4 text-xs text-text-secondary">{s.suspendedSince || '—'}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-end gap-2">
                    {onTestKioskScan && (
                      <button
                        type="button"
                        data-testid={`test-gate-btn-${s.id}`}
                        onClick={() => onTestKioskScan(s)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:bg-danger-bg text-danger text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95"
                        title={`Test Gate Kiosk scan for ${s.studentName}`}
                      >
                        <QrCode size={13} />
                        <span>Test Gate</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSendReminder(s)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 ${
                        remindedStudents[s.id]
                          ? 'border-success bg-success-bg text-success'
                          : 'border-success bg-success-bg hover:bg-success-bg text-success'
                      }`}
                      title={remindedStudents[s.id] ? `WhatsApp notice sent at ${remindedStudents[s.id]}` : `Send WhatsApp notice to ${s.studentName}`}
                    >
                      <MessageCircle size={13} className="text-success" />
                      <span>{remindedStudents[s.id] ? 'Reminded ✓' : 'WhatsApp'}</span>
                    </button>
                    {onSuspendStudent && s.status && s.status !== 'SUSPENDED' ? (
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() => onSuspendStudent(s)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-danger bg-danger-bg hover:bg-danger hover:text-white text-danger text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50"
                        title={`Suspend ${s.studentName}`}
                      >
                        <Ban size={13} />
                        <span>Suspend</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() => onRestoreStudent(s)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-success bg-success-bg hover:bg-success hover:text-on-success text-success text-xs font-semibold motion-safe:transition-all cursor-pointer shadow-2xs active:scale-95 disabled:opacity-50"
                        title={`Manually restore ${s.studentName}`}
                      >
                        <RotateCcw size={13} />
                        <span>Restore</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      {totalRows > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-text-secondary">
          <span className="text-xs sm:text-sm text-center sm:text-left">
            Showing {startItem}–{endItem} of {totalRows} results
          </span>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <label htmlFor="rows-per-page-finance-auto-suspend" className="text-xs text-text-secondary whitespace-nowrap">
                Rows per page:
              </label>
              <select
                id="rows-per-page-finance-auto-suspend"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="rounded border border-border bg-surface px-2 py-1 text-xs text-text-primary"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="mgr-btn-ghost mgr-btn-sm"
                disabled={effectivePage <= 0}
                onClick={onPrevPage}
              >
                Previous
              </button>
              <span className="text-xs text-text-secondary px-1 whitespace-nowrap">
                Page {effectivePage + 1} of {pageCount}
              </span>
              <button
                type="button"
                className="mgr-btn-ghost mgr-btn-sm"
                disabled={effectivePage >= pageCount - 1}
                onClick={onNextPage}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

