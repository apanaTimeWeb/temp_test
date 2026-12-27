'use client';

import { AdminFinanceSecurityDepositsEmptyState } from '@/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsEmptyState';
import type { AdminFinanceSecurityDeposit, DepositSortField } from '@/app/frontend_admin/admin_finance/finance_security_deposits/types/AdminFinanceSecurityDepositsTypes';
import { formatAdminFinanceSecurityDepositsCurrency } from '@/app/frontend_admin/admin_finance/finance_security_deposits/utils/formatAdminFinanceSecurityDepositsCurrency';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import {
  AlertTriangle, Armchair, ArrowDown, ArrowUp, ArrowUpDown,
  Building, Calendar, Minus, ShieldCheck, Undo2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  return digits.length <= 4 ? '••••' : `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

const STATUS_BADGE: Record<string, string> = {
  held: 'bg-primary-subtle text-primary-text border-border-focus',
  refunded: 'bg-success-bg text-success-text border-success',
  forfeited: 'bg-danger-bg text-danger-text border-danger',
};

const STATUS_DEFAULT_LABEL: Record<string, string> = {
  held: 'In Escrow (Held)',
  refunded: 'Refunded (Cleared)',
  forfeited: 'Forfeited',
};

export interface AdminFinanceSecurityDepositsTableProps {
  filtered: AdminFinanceSecurityDeposit[];
  paginated: AdminFinanceSecurityDeposit[];
  sortField: DepositSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: DepositSortField) => void;
  onOpenRefund: (d: AdminFinanceSecurityDeposit) => void;
  onOpenDeduct: (d: AdminFinanceSecurityDeposit) => void;
  startItem: number;
  endItem: number;
  totalRows: number;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  effectivePage: number;
  pageCount: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  labels: { student: string; seatBranch: string; deposit: string; status: string; collectedBy: string; collectedDate: string; deduction: string; refundedDate: string; actions: string; noDeposits: string };
}

function DepositStatusBadge({ status, tl }: { status: string; tl: (k: string, f: string) => string }) {
  const key = status === 'held' ? 'BADGE_HELD_FULL' : status === 'refunded' ? 'BADGE_REFUNDED_FULL' : 'FORFEITED';
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${STATUS_BADGE[status] || 'bg-card text-text-secondary border-border'}`}>
      <ShieldCheck size={12} aria-hidden="true" />
      <span>{tl(key, STATUS_DEFAULT_LABEL[status] || status)}</span>
    </span>
  );
}

function DepositRowActions({
  deposit: d, mobile, onOpenRefund, onOpenDeduct, tl,
}: {
  deposit: AdminFinanceSecurityDeposit;
  mobile?: boolean;
  onOpenRefund: (d: AdminFinanceSecurityDeposit) => void;
  onOpenDeduct: (d: AdminFinanceSecurityDeposit) => void;
  tl: (k: string, f: string) => string;
}) {
  if (d.status !== 'held') return mobile ? null : <span className="text-text-secondary text-xs italic">{tl('SETTLED_LABEL', 'Settled')}</span>;
  return (
    <div className={mobile ? 'flex flex-wrap items-center gap-2 pt-2 border-t border-border' : 'flex items-center justify-end gap-1.5'}>
      <button type="button" onClick={() => onOpenRefund(d)} className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg text-xs font-semibold bg-success text-on-success hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card cursor-pointer ${mobile ? 'flex-1 px-3 py-2' : 'px-2.5 py-1.5 motion-safe:transition-transform motion-safe:active:scale-95'}`} title={tl('REFUND_ROW_TITLE', 'Process Exit Clearance & Release Deposit')}>
        <Undo2 size={mobile ? 14 : 12} aria-hidden="true" /><span>{tl('REFUND_BTN', 'Refund')}</span>
      </button>
      <button type="button" onClick={() => onOpenDeduct(d)} className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg text-xs font-semibold bg-card hover:bg-surface-hover border border-border text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${mobile ? 'flex-1 px-3 py-2' : 'px-2.5 py-1.5 motion-safe:transition-colors'}`} title={tl('DEDUCT_ROW_TITLE', 'Log damage or penalty deduction')}>
        <Minus size={mobile ? 14 : 12} className="text-danger-text" aria-hidden="true" /><span>{tl('DEDUCT_BTN', 'Deduct')}</span>
      </button>
    </div>
  );
}

export function AdminFinanceSecurityDepositsTable({
  paginated, sortField, sortDirection, onToggleSort, onOpenRefund, onOpenDeduct,
  totalRows, pageSize, onPageSizeChange, effectivePage, onPrevPage, onNextPage, labels,
}: AdminFinanceSecurityDepositsTableProps) {
  const t = useTranslations('ADMIN_FINANCE_SECURITY_DEPOSITS');
  const tl = (k: string, f: string) => (typeof t.has === 'function' && t.has(k) ? t(k) : f);
  const renderSortableHeader = (field: DepositSortField, label: string, align: 'left' | 'right' = 'left') => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-text-secondary ${align === 'right' ? 'text-end' : 'text-start'}`}>
        <button type="button" onClick={() => onToggleSort(field)} className={`group inline-flex min-h-11 items-center gap-1.5 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 motion-safe:transition-colors cursor-pointer ${align === 'right' ? 'ms-auto' : ''}`}>
          <span>{label}</span>
          {isActive ? (sortDirection === 'asc' ? <ArrowUp size={13} className="text-primary-text font-bold shrink-0" aria-hidden="true" /> : <ArrowDown size={13} className="text-primary-text font-bold shrink-0" aria-hidden="true" />) : <ArrowUpDown size={13} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" aria-hidden="true" />}
        </button>
      </th>
    );
  };

  const emptyBlock = (subtitle?: string) => (
    <AdminFinanceSecurityDepositsEmptyState>
      <div className="p-3 rounded-full bg-surface-highlight border border-border w-12 h-12 flex items-center justify-center mx-auto mb-3 text-text-secondary"><AlertTriangle size={20} aria-hidden="true" /></div>
      <p className="font-semibold text-text-primary">{labels.noDeposits}</p>
      {subtitle && <p className="text-xs text-text-secondary mt-1">{subtitle}</p>}
    </AdminFinanceSecurityDepositsEmptyState>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:hidden" aria-label={labels.student}>
        {paginated.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center">{emptyBlock()}</div>
        ) : (
          paginated.map((d) => {
            const netRefundable = Math.max(0, d.depositAmount - (d.deductionAmount || 0));
            return (
              <article key={`mobile-${d.id}`} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-text-primary">{displayValue(d.studentName)}</div>
                    <div className="font-mono text-xs text-text-secondary">{displayValue(d.smartId)}</div>
                    {d.phone ? <div className="text-xs text-text-secondary mt-0.5">{maskPhone(d.phone)}</div> : null}
                  </div>
                  <DepositStatusBadge status={d.status} tl={tl} />
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div><dt className="text-text-secondary">{labels.deposit}</dt><dd className="font-bold text-text-primary tabular-nums">{formatAdminFinanceSecurityDepositsCurrency(d.depositAmount, 0, d.currency ?? 'INR')}</dd></div>
                  <div><dt className="text-text-secondary">{labels.refundedDate}</dt><dd className="font-semibold text-text-primary tabular-nums">{d.status === 'held' ? formatAdminFinanceSecurityDepositsCurrency(netRefundable, 0, d.currency ?? 'INR') : d.status === 'forfeited' ? (d.refundedDate || tl('RETAINED_LABEL', 'Retained')) : d.refundedDate || '—'}</dd></div>
                  <div><dt className="text-text-secondary">{labels.deduction}</dt><dd className={d.deductionAmount > 0 ? 'font-bold text-danger-text tabular-nums' : 'text-text-secondary'}>{d.deductionAmount > 0 ? `- ${formatAdminFinanceSecurityDepositsCurrency(d.deductionAmount, 0, d.currency ?? 'INR')}` : '—'}</dd></div>
                  <div><dt className="text-text-secondary">{labels.collectedBy}</dt><dd className="text-text-primary">{displayValue(d.collectedBy)}</dd></div>
                  <div><dt className="text-text-secondary">{labels.seatBranch}</dt><dd className="text-text-primary">{displayValue(d.seat)} · {displayValue(d.branch)}</dd></div>
                  <div><dt className="text-text-secondary">{labels.collectedDate}</dt><dd className="text-text-primary tabular-nums">{displayValue(d.collectedDate)}</dd></div>
                </dl>
                <DepositRowActions deposit={d} mobile onOpenRefund={onOpenRefund} onOpenDeduct={onOpenDeduct} tl={tl} />
              </article>
            );
          })
        )}
      </div>

      <div className="hidden md:block w-full overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-start border-collapse">
          <thead className="whitespace-nowrap">
            <tr className="border-b border-border bg-surface-highlight">
              {renderSortableHeader('studentName', labels.student, 'left')}
              <th scope="col" className="text-start py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-text-secondary">{labels.seatBranch}</th>
              {renderSortableHeader('depositAmount', labels.deposit, 'right')}
              {renderSortableHeader('status', labels.status, 'left')}
              {renderSortableHeader('collectedBy', labels.collectedBy, 'left')}
              {renderSortableHeader('collectedDate', labels.collectedDate, 'left')}
              {renderSortableHeader('deductionAmount', labels.deduction, 'right')}
              {renderSortableHeader('refundedDate', labels.refundedDate, 'left')}
              <th scope="col" className="sticky end-0 z-10 border-s border-border bg-surface-highlight text-end py-3.5 px-4 font-semibold text-xs uppercase tracking-wider text-text-secondary">{labels.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card text-xs">
            {paginated.length === 0 ? (
              <tr><td colSpan={9} className="py-12">{emptyBlock(tl('EMPTY_SUBTITLE', 'Try adjusting your search criteria, status filter, or time horizon.'))}</td></tr>
            ) : (
              paginated.map((d) => {
                const netRefundable = Math.max(0, d.depositAmount - (d.deductionAmount || 0));
                return (
                  <tr key={d.id} className="motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra group">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-subtle text-primary-text border border-border-focus flex items-center justify-center shrink-0 font-bold text-xs">{d.studentName.trim().charAt(0) || '—'}</div>
                        <div>
                          <div className="font-bold text-text-primary flex items-center gap-2"><span>{d.studentName}</span><span className="font-mono text-xs font-semibold text-text-secondary">({d.smartId})</span></div>
                          {d.phone ? <div className="text-xs text-text-secondary mt-0.5">{maskPhone(d.phone)}</div> : null}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono font-bold text-text-primary bg-surface-highlight border border-border"><Armchair size={12} className="text-text-secondary" aria-hidden="true" /><span>{tl('SEAT_LABEL', 'Seat')} {d.seat || 'N/A'}</span></div>
                        <div className="text-xs text-text-secondary flex items-center gap-1"><Building size={11} aria-hidden="true" /><span>{displayValue(d.branch)}</span></div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-end"><span className="font-bold font-sans text-text-primary text-sm tabular-nums">{formatAdminFinanceSecurityDepositsCurrency(d.depositAmount, 0, d.currency ?? 'INR')}</span></td>
                    <td className="py-3.5 px-4"><DepositStatusBadge status={d.status} tl={tl} /></td>
                    <td className="py-3.5 px-4"><span className="text-text-secondary">{d.collectedBy}</span></td>
                    <td className="py-3.5 px-4"><div className="flex items-center gap-1 text-text-secondary tabular-nums"><Calendar size={12} aria-hidden="true" /><span>{d.collectedDate}</span></div></td>
                    <td className="py-3.5 px-4 text-end">
                      {d.deductionAmount > 0 ? (
                        <div>
                          <span className="font-bold text-danger-text tabular-nums">- {formatAdminFinanceSecurityDepositsCurrency(d.deductionAmount, 0, d.currency ?? 'INR')}</span>
                          {d.deductionReason && <div className="text-xs text-text-secondary truncate max-w-36 ms-auto" title={d.deductionReason}>{d.deductionReason}</div>}
                        </div>
                      ) : <span className="text-text-secondary">—</span>}
                    </td>
                    <td className="py-3.5 px-4">
                      {d.status === 'refunded' ? (
                        <div><div className="font-semibold text-success-text">{tl('DISBURSED', 'Disbursed')}</div><div className="text-xs text-text-secondary tabular-nums">{d.refundedDate || tl('COMPLETED_LABEL', 'Completed')}</div></div>
                      ) : d.status === 'held' ? (
                        <div className="text-text-secondary tabular-nums">{tl('NET_PREFIX', 'Net:')} <strong className="text-text-primary font-bold">{formatAdminFinanceSecurityDepositsCurrency(netRefundable, 0, d.currency ?? 'INR')}</strong></div>
                      ) : <span className="text-text-secondary text-xs">{tl('RETAINED_LABEL', 'Retained')}</span>}
                    </td>
                    <td className="sticky end-0 z-10 border-s border-border bg-card group-even:bg-surface-zebra group-hover:bg-surface-hover py-3.5 px-4 text-end whitespace-nowrap"><DepositRowActions deposit={d} onOpenRefund={onOpenRefund} onOpenDeduct={onOpenDeduct} tl={tl} /></td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <AdminTablePagination page={effectivePage} pageSize={pageSize} totalRows={totalRows} pageSizeOptions={[5, 10, 20, 50]} onPageChange={(nextPage) => { if (nextPage < effectivePage) onPrevPage(); else if (nextPage > effectivePage) onNextPage(); }} onPageSizeChange={onPageSizeChange} labels={{ showing: tl('PAG_SHOWING', 'Showing'), of: tl('PAG_OF', 'of'), results: tl('PAG_RESULTS', 'results'), rowsPerPage: tl('PAG_ROWS', 'Rows per page:'), previous: tl('PAG_PREV', 'Previous'), next: tl('PAG_NEXT', 'Next'), page: tl('PAG_PAGE', 'Page') }} />
    </div>
  );
}
export default AdminFinanceSecurityDepositsTable;
