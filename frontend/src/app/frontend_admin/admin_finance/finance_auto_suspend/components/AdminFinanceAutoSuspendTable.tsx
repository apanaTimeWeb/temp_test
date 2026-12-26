'use client';

import { AdminFinanceAutoSuspendEmptyState } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendEmptyState';
import type { AdminFinanceAutoSuspendSuspendedStudent, SuspendSortField } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { formatAdminFinanceAutoSuspendCurrency } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/formatAdminFinanceAutoSuspendCurrency';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import {
  AlertTriangle, Armchair, ArrowDown, ArrowUp, ArrowUpDown, Building,
  Calendar, Check, Clock, MessageCircle, QrCode, RotateCcw,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  return digits.length <= 4 ? '••••' : `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export interface AdminFinanceAutoSuspendTableProps {
  filtered: AdminFinanceAutoSuspendSuspendedStudent[];
  paginated: AdminFinanceAutoSuspendSuspendedStudent[];
  totalRows: number;
  startItem: number;
  endItem: number;
  pageSize: number;
  effectivePage: number;
  pageCount: number;
  sortField: SuspendSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: SuspendSortField) => void;
  onPageChange?: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onSendReminder: (student: AdminFinanceAutoSuspendSuspendedStudent) => void;
  onRestoreStudent: (student: AdminFinanceAutoSuspendSuspendedStudent) => void;
  onTestKioskScan: (student: AdminFinanceAutoSuspendSuspendedStudent) => void;
  isMutating?: boolean;
  remindedStudents?: Record<string, string>;
  shiftLabels: Record<string, string>;
  labels: {
    student: string;
    seat: string;
    shift: string;
    branch: string;
    dues: string;
    daysOverdue: string;
    suspendedSince: string;
    actions: string;
    noStudents: string;
    whatsapp?: string;
    restore?: string;
    sentPrefix?: string;
    emptySubtitle?: string;
    mobileCardsAria?: string;
    formatDaysDue?: (days: number) => string;
    formatSeatPrefix?: (seat: string) => string;
    formatGateTest?: (name: string) => string;
  };
}

function AutoSuspendOverdueBadge({ days, formatDaysDue }: { days: number; formatDaysDue?: (days: number) => string }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border shrink-0 ${days >= 14 ? 'bg-danger-bg text-danger-text border-danger' : 'bg-warning-bg text-warning-text border-warning'}`}>
      <Clock size={11} aria-hidden="true" />
      <span>{formatDaysDue ? formatDaysDue(days) : `${days} Days Due`}</span>
    </span>
  );
}

function AutoSuspendRowActions({
  student,
  wasReminded,
  mobile,
  whatsappLabel,
  restoreLabel,
  sentPrefix,
  gateTestAria,
  onTestKioskScan,
  onSendReminder,
  onRestoreStudent,
  isMutating = false,
}: {
  student: AdminFinanceAutoSuspendSuspendedStudent;
  wasReminded?: string;
  mobile?: boolean;
  whatsappLabel: string;
  restoreLabel: string;
  sentPrefix: string;
  gateTestAria: string;
  onTestKioskScan: (s: AdminFinanceAutoSuspendSuspendedStudent) => void;
  onSendReminder: (s: AdminFinanceAutoSuspendSuspendedStudent) => void;
  onRestoreStudent: (s: AdminFinanceAutoSuspendSuspendedStudent) => void;
  isMutating?: boolean;
}) {
  return (
    <div className={mobile ? 'flex flex-wrap items-center gap-2 pt-2 border-t border-border' : 'flex items-center justify-end gap-1.5'}>
      <button type="button" onClick={() => onTestKioskScan(student)} aria-label={gateTestAria} className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary cursor-pointer motion-safe:transition-colors ${mobile ? 'px-3' : 'p-1.5'}`} title={gateTestAria}>
        <QrCode size={mobile ? 16 : 14} aria-hidden="true" />
      </button>
      <button type="button" onClick={() => onSendReminder(student)} className={`inline-flex min-h-11 ${mobile ? 'flex-1 justify-center gap-1.5 px-3 py-2' : 'items-center gap-1 px-2.5 py-1.5'} rounded-lg text-xs font-semibold border motion-safe:transition-colors cursor-pointer ${wasReminded ? 'bg-success-bg text-success-text border-success' : 'bg-primary hover:bg-primary-hover text-on-primary border-transparent shadow-card'}`} title={wasReminded ? `${sentPrefix} ${wasReminded}` : whatsappLabel}>
        {wasReminded ? <Check size={mobile ? 14 : 12} aria-hidden="true" /> : <MessageCircle size={mobile ? 14 : 12} aria-hidden="true" />}
        <span className={mobile ? '' : 'hidden sm:inline'}>{wasReminded ? `${sentPrefix} ${wasReminded}` : whatsappLabel}</span>
      </button>
      <button type="button" disabled={isMutating} onClick={() => onRestoreStudent(student)} className={`inline-flex min-h-11 ${mobile ? 'flex-1 justify-center gap-1.5 px-3 py-2' : 'items-center gap-1 px-2.5 py-1.5'} rounded-lg text-xs font-semibold bg-card hover:bg-surface-hover border border-border text-text-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors`} title={restoreLabel}>
        <RotateCcw size={mobile ? 14 : 12} className="text-text-secondary" aria-hidden="true" />
        <span className={mobile ? '' : 'hidden sm:inline'}>{restoreLabel}</span>
      </button>
    </div>
  );
}

export function AdminFinanceAutoSuspendTable({
  paginated,
  totalRows,
  pageSize,
  effectivePage,
  sortField,
  sortDirection,
  onToggleSort,
  onPageChange,
  onPageSizeChange,
  onPrevPage,
  onNextPage,
  onSendReminder,
  onRestoreStudent,
  onTestKioskScan,
  isMutating = false,
  remindedStudents = {},
  shiftLabels,
  labels,
}: AdminFinanceAutoSuspendTableProps) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  const renderSortableHeader = (field: SuspendSortField, label: string) => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className="text-start py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-text-secondary">
        <button type="button" onClick={() => onToggleSort(field)} className="group inline-flex min-h-11 items-center gap-1.5 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 motion-safe:transition-colors cursor-pointer">
          <span>{label}</span>
          {isActive ? (sortDirection === 'asc' ? <ArrowUp size={13} className="text-primary-text font-bold shrink-0" aria-hidden="true" /> : <ArrowDown size={13} className="text-primary-text font-bold shrink-0" aria-hidden="true" />) : <ArrowUpDown size={13} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" aria-hidden="true" />}
        </button>
      </th>
    );
  };

  const emptyBlock = (subtitle?: string) => (
    <AdminFinanceAutoSuspendEmptyState>
      <div className="p-3 rounded-full bg-surface-highlight border border-border w-12 h-12 flex items-center justify-center mx-auto mb-3 text-text-secondary"><AlertTriangle size={20} aria-hidden="true" /></div>
      <p className="font-semibold text-text-primary">{labels.noStudents}</p>
      {subtitle && <p className="text-xs text-text-secondary mt-1">{subtitle}</p>}
    </AdminFinanceAutoSuspendEmptyState>
  );

  const whatsappLabel = labels.whatsapp ?? 'WhatsApp';
  const restoreLabel = labels.restore ?? 'Restore';
  const sentPrefix = labels.sentPrefix ?? 'Sent';
  const gateTestAria = (name: string) =>
    labels.formatGateTest ? labels.formatGateTest(name) : `Simulate Turnstile Gate QR Scan for ${name}`;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:hidden" aria-label={labels.mobileCardsAria ?? labels.student}>
        {paginated.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center">{emptyBlock()}</div>
        ) : (
          paginated.map((student) => (
            <article key={`mobile-${student.id}`} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-text-primary">{displayValue(student.studentName)}</div>
                  <div className="font-mono text-xs text-text-secondary">{displayValue(student.smartId)}</div>
                  {student.phone ? <div className="text-xs text-text-secondary mt-0.5">{maskPhone(student.phone)}</div> : null}
                </div>
                <AutoSuspendOverdueBadge days={student.daysOverdue} formatDaysDue={labels.formatDaysDue} />
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div><dt className="text-text-secondary">{labels.seat}</dt><dd className="font-semibold text-text-primary">{displayValue(student.seat)} · {shiftLabels[student.shift] || displayValue(student.shift)}</dd></div>
                <div><dt className="text-text-secondary">{labels.dues}</dt><dd className="font-bold text-danger-text">{formatAdminFinanceAutoSuspendCurrency(student.duesAmount, 0, student.currency)}</dd></div>
                <div><dt className="text-text-secondary">{labels.branch}</dt><dd className="text-text-primary">{displayValue(student.branch)}</dd></div>
                <div><dt className="text-text-secondary">{labels.suspendedSince}</dt><dd className="text-text-primary">{displayValue(student.suspendedSince)}</dd></div>
              </dl>
              <AutoSuspendRowActions
                student={student}
                wasReminded={remindedStudents[student.memberUuid ?? String(student.id)]}
                mobile
                whatsappLabel={whatsappLabel}
                restoreLabel={restoreLabel}
                sentPrefix={sentPrefix}
                gateTestAria={gateTestAria(student.studentName)}
                onTestKioskScan={onTestKioskScan}
                onSendReminder={onSendReminder}
                onRestoreStudent={onRestoreStudent}
                isMutating={isMutating}
              />
            </article>
          ))
        )}
      </div>

      <div className="hidden md:block w-full overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-max text-start border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface-highlight">
              {renderSortableHeader('studentName', labels.student)}
              {renderSortableHeader('seat', labels.seat)}
              <th scope="col" className="text-start py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-text-secondary">{labels.branch}</th>
              {renderSortableHeader('duesAmount', labels.dues)}
              {renderSortableHeader('daysOverdue', labels.daysOverdue)}
              {renderSortableHeader('suspendedSince', labels.suspendedSince)}
              <th scope="col" className="text-end py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-text-secondary">{labels.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card text-xs">
            {paginated.length === 0 ? (
              <tr><td colSpan={7} className="py-12">{emptyBlock(labels.emptySubtitle ?? 'Try adjusting your search criteria or shift filters.')}</td></tr>
            ) : (
              paginated.map((student) => (
                <tr key={student.id} className="hover:bg-surface-hover motion-safe:transition-colors group">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-danger-bg text-danger-text border border-danger flex items-center justify-center shrink-0 font-bold text-xs">{student.studentName.trim().charAt(0) || '—'}</div>
                      <div>
                        <div className="font-bold text-text-primary flex items-center gap-2">
                          <span>{displayValue(student.studentName)}</span>
                          <span className="font-mono text-xs font-semibold text-text-secondary">({displayValue(student.smartId)})</span>
                        </div>
                        {student.phone ? <div className="text-xs text-text-secondary mt-0.5">{maskPhone(student.phone)}</div> : null}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono font-bold text-text-primary bg-surface-highlight border border-border"><Armchair size={12} className="text-text-secondary" aria-hidden="true" /><span>{labels.formatSeatPrefix ? labels.formatSeatPrefix(student.seat) : `Seat ${student.seat}`}</span></div>
                      <div className="text-xs text-text-secondary">{shiftLabels[student.shift] || student.shift}</div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4"><span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-surface-highlight text-text-secondary border border-border"><Building size={11} aria-hidden="true" />{displayValue(student.branch)}</span></td>
                  <td className="py-3.5 px-4"><span className="font-bold text-danger-text">{formatAdminFinanceAutoSuspendCurrency(student.duesAmount, 0, student.currency)}</span><div className="text-xs text-text-secondary">{displayValue(student.planName)}</div></td>
                  <td className="py-3.5 px-4"><AutoSuspendOverdueBadge days={student.daysOverdue} formatDaysDue={labels.formatDaysDue} /></td>
                  <td className="py-3.5 px-4"><div className="flex items-center gap-1.5 text-text-secondary"><Calendar size={12} aria-hidden="true" /><span>{student.suspendedSince}</span></div></td>
                  <td className="py-3.5 px-4 text-end">
                    <AutoSuspendRowActions
                      student={student}
                      wasReminded={remindedStudents[student.memberUuid ?? String(student.id)]}
                      whatsappLabel={whatsappLabel}
                      restoreLabel={restoreLabel}
                      sentPrefix={sentPrefix}
                      gateTestAria={gateTestAria(student.studentName)}
                      onTestKioskScan={onTestKioskScan}
                      onSendReminder={onSendReminder}
                      onRestoreStudent={onRestoreStudent}
                      isMutating={isMutating}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AdminTablePagination
        page={effectivePage}
        pageSize={pageSize}
        totalRows={totalRows}
        onPageChange={(nextPage) => {
          if (onPageChange) {
            onPageChange(nextPage);
            return;
          }
          if (nextPage === effectivePage) return;
          if (nextPage > effectivePage) onNextPage();
          else onPrevPage();
        }}
        onPageSizeChange={onPageSizeChange}
        labels={{
          showing: tl('PAG_SHOWING', 'Showing'),
          of: tl('PAG_OF', 'of'),
          results: tl('PAG_RESULTS', 'defaulters'),
          rowsPerPage: tl('ROWS_PER_PAGE', 'Rows per page:'),
          previous: tl('PREV_PAGE', 'Previous Page'),
          next: tl('NEXT_PAGE', 'Next Page'),
          page: tl('PAG_PAGE', 'Page'),
        }}
      />
    </div>
  );
}
