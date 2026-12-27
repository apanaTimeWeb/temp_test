'use client';

import { ManagerFinanceSubscriptionsEmptyState } from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_empty_states/ManagerFinanceSubscriptionsEmptyState';
import type { SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { ArrowDown, ArrowUp, ArrowUpDown, ClipboardList, Eye, RefreshCw, TrendingUp } from 'lucide-react';
import { useId } from 'react';

const STATUS_BADGE: Record<string, string> = {
  active: 'fin-badge fin-badge--success',
  expired: 'fin-badge fin-badge--danger',
  suspended: 'fin-badge fin-badge--warning',
  cancelled: 'fin-badge fin-badge--neutral',
};

function daysLeftBadgeClass(days: number) {
  if (days < 0) return 'fin-badge fin-badge--danger';
  if (days <= 7) return 'fin-badge fin-badge--danger';
  if (days <= 15) return 'fin-badge fin-badge--warning';
  return 'fin-badge fin-badge--success';
}

export type SubSortField = 'studentName' | 'smartId' | 'plan' | 'startDate' | 'endDate' | 'daysLeft' | 'total' | 'due' | 'status';

export interface ManagerFinanceSubscriptionsTableProps {
  filteredRows: SubscriptionListRecord[];
  paginated: SubscriptionListRecord[];
  searchQuery: string;
  totalRows: number;
  startItem: number;
  endItem: number;
  pageSize: number;
  effectivePage: number;
  pageCount: number;
  sortField: SubSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: SubSortField) => void;
  onPageSizeChange: (size: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onSelectSubscription: (sub: SubscriptionListRecord) => void;
  onRenewSubscription?: (sub: SubscriptionListRecord) => void;
  onUpgradeSubscription?: (sub: SubscriptionListRecord) => void;
  formatCurrency: (amount: number) => string;
  formatDate: (date: string) => string;
  displayPlan: (val: string) => string;
  labels: {
    student: string;
    smartId: string;
    plan: string;
    startDate: string;
    endDate: string;
    daysLeft: string;
    baseInr: string;
    discountInr: string;
    totalInr: string;
    paidInr: string;
    dueInr: string;
    status: string;
    actions: string;
    noSubscriptions: string;
    renewalUnavailable: string;
    renewalUnavailableHint: string;
    view: string;
    daysAgoCount: (count: number) => string;
    daysCount: (count: number) => string;
    translateStatus: (s: string) => string;
  };
}

export default function ManagerFinanceSubscriptionsTable({
  filteredRows,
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
  onSelectSubscription,
  onRenewSubscription,
  onUpgradeSubscription,
  formatCurrency,
  formatDate,
  displayPlan,
  labels,
}: ManagerFinanceSubscriptionsTableProps) {
  const rowsPerPageId = useId();
  const renderSortableHeader = (field: SubSortField, label: string, align: 'left' | 'right' = 'left') => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-3 px-4 ${align === 'right' ? 'text-right' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className={`group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${align === 'right' ? 'ml-auto' : ''}`}
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp size={14} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDown size={14} className="text-primary-text font-bold shrink-0" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-colors shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };
  return (
    <div className="w-full fin-card overflow-x-auto">
      <table className="w-full min-w-[780px]">
        <thead className="whitespace-nowrap">
          <tr className="fin-table-header-row bg-surface-highlight text-xs uppercase text-text-secondary font-semibold">
            {renderSortableHeader('studentName', labels.student)}
            {renderSortableHeader('plan', labels.plan)}
            {renderSortableHeader('endDate', `${labels.startDate} / ${labels.endDate}`)}
            {renderSortableHeader('daysLeft', labels.daysLeft)}
            {renderSortableHeader('total', labels.totalInr, 'right')}
            <th className="text-right py-3 px-3">{labels.paidInr}</th>
            {renderSortableHeader('due', labels.dueInr, 'right')}
            {renderSortableHeader('status', labels.status)}
            <th className="text-right py-3 px-3">{labels.actions}</th>
          </tr>
        </thead>
        <tbody>
          {filteredRows.length === 0 ? (
            <tr>
              <td colSpan={9}>
                <ManagerFinanceSubscriptionsEmptyState className="fin-empty-state">
                  <div className="fin-empty-state__icon"><ClipboardList size={28} aria-hidden="true" /></div>
                  <p className="fin-empty-state__title">
                    {searchQuery ? 'No subscriptions matching your search query.' : labels.noSubscriptions}
                  </p>
                </ManagerFinanceSubscriptionsEmptyState>
              </td>
            </tr>
          ) : (
            paginated.map((s) => {
              const memberExpiredConflict = s.status === 'active' && s.memberStatus?.toUpperCase() === 'EXPIRED';
              return (
              <tr key={s.id} className="fin-table-hover-row fin-table-row border-b border-border last:border-0 hover:bg-surface-hover even:bg-surface-zebra h-12">
                <td className="py-2.5 px-3">
                  <div className="fin-cell-name truncate max-w-[160px]">{s.studentName}</div>
                  <div className="fin-mono text-xs text-text-secondary">{s.smartId}</div>
                </td>
                <td className="py-2.5 px-3">
                  <div className="fin-text-body text-xs truncate max-w-[150px]">{displayPlan(s.plan)}</div>
                  <div className="fin-cell-subtext text-xs">{s.shift}</div>
                </td>
                <td className="py-2.5 px-3 fin-cell-subtext text-xs whitespace-nowrap">
                  <div>{formatDate(s.startDate)}</div>
                  <div className="text-text-primary font-medium">{formatDate(s.endDate)}</div>
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <span className={daysLeftBadgeClass(s.daysLeft)}>
                    {s.daysLeft < 0 ? labels.daysAgoCount(Math.abs(s.daysLeft)) : labels.daysCount(s.daysLeft)}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <div className="font-semibold fin-text-body text-xs">{formatCurrency(s.total)}</div>
                  {s.discount > 0 && <div className="text-xs fin-text-success">−{formatCurrency(s.discount)}</div>}
                </td>
                <td className="py-2.5 px-3 text-right fin-text-success text-xs whitespace-nowrap">{formatCurrency(s.paid)}</td>
                <td className={`py-2.5 px-3 text-right font-semibold text-xs whitespace-nowrap ${s.due > 0 ? 'fin-text-danger' : 'fin-text-body'}`}>
                  {formatCurrency(s.due)}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  {memberExpiredConflict ? (
                    <span className="fin-badge fin-badge--warning" title="Member record is EXPIRED / Alumni while subscription row is still ACTIVE">
                      Member Expired
                    </span>
                  ) : (
                    <span className={STATUS_BADGE[s.status] || 'fin-badge fin-badge--neutral'}>{labels.translateStatus(s.status)}</span>
                  )}
                </td>
                <td className="py-2.5 px-3 whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      className="min-h-11 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-success-bg text-success-text hover:opacity-90 border border-success cursor-pointer motion-safe:transition-colors shadow-sm"
                      onClick={() => (onRenewSubscription ? onRenewSubscription(s) : onSelectSubscription(s))}
                      title={`Renew subscription plan for ${s.studentName}`}
                    >
                      <RefreshCw size={11} aria-hidden="true" /> Renew
                    </button>
                    {onUpgradeSubscription && (
                      <button
                        type="button"
                        data-testid={`upgrade-plan-btn-${s.id}`}
                        className="min-h-11 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-primary-subtle text-primary-text hover:opacity-90 border border-border cursor-pointer motion-safe:transition-colors shadow-sm"
                        onClick={() => onUpgradeSubscription(s)}
                        title={`Pro-rata plan upgrade for ${s.studentName}`}
                      >
                        <TrendingUp size={11} aria-hidden="true" /> Upgrade
                      </button>
                    )}
                    <button
                      type="button"
                      className="min-h-11 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold bg-info-bg text-info-text hover:opacity-90 border border-info cursor-pointer motion-safe:transition-colors shadow-sm"
                      onClick={() => onSelectSubscription(s)}
                      title="View Subscription Details"
                    >
                      <Eye size={11} aria-hidden="true" /> {labels.view}
                    </button>
                  </div>
                </td>
              </tr>
              );
            })
          )}
        </tbody>
      </table>

      {totalRows > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-text-secondary">
          <span>
            Showing {startItem}–{endItem} of {totalRows} results
          </span>
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap justify-center sm:justify-end">
            <div className="flex items-center gap-1.5">
              <label htmlFor={rowsPerPageId} className="text-xs text-text-secondary whitespace-nowrap">
                Rows per page:
              </label>
              <select
                id={rowsPerPageId}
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
              <button
                type="button"
                className="min-h-11 px-3 py-1 rounded-lg border border-border bg-card text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors"
                disabled={effectivePage <= 0}
                onClick={onPrevPage}
              >
                Previous
              </button>
              <span className="text-xs text-text-secondary px-1">
                Page {effectivePage + 1} of {pageCount}
              </span>
              <button
                type="button"
                className="min-h-11 px-3 py-1 rounded-lg border border-border bg-card text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-colors"
                disabled={effectivePage >= pageCount - 1}
                onClick={onNextPage}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
