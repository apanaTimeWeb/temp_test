// components/AdminAccountsDailySettlementTable.tsx
'use client';
import AdminAccountsDailySettlementEmptyState from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementEmptyState';
import { AdminAccountsDailySettlementMobileCard } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementMobileCard';
import { AdminAccountsDailySettlementTableRow } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementTableRow';
import type { DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

interface Props {
  records: DailySettlementRecord[];
  onApprove: (record: DailySettlementRecord) => void;
  onFlag: (record: DailySettlementRecord) => void;
  onViewDetail?: (record: DailySettlementRecord) => void;
  onResetFilters: () => void;
}

export function AdminAccountsDailySettlementTable({
  records,
  onApprove,
  onFlag,
  onViewDetail,
  onResetFilters,
}: Props) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);
  type DailySettlementSortField =
    | 'date'
    | 'branchName'
    | 'managerName'
    | 'openingCash'
    | 'collections'
    | 'expenses'
    | 'expectedCash'
    | 'handoverCash'
    | 'difference'
    | 'status';
  const [sortField, setSortField] = useState<DailySettlementSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const toggleSort = (field: DailySettlementSortField) => {
    setPage(0);
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedRecords = useMemo(() => {
    if (!sortField) return records;
    return [...records].sort((a, b) => {
      let aVal: string | number | undefined;
      let bVal: string | number | undefined;
      switch (sortField) {
        case 'collections':
          aVal = a.cashCollected + a.upiCollected;
          bVal = b.cashCollected + b.upiCollected;
          break;
        case 'expenses':
          aVal = a.expensesPaid;
          bVal = b.expensesPaid;
          break;
        case 'expectedCash':
          aVal = a.expectedClosingCash;
          bVal = b.expectedClosingCash;
          break;
        case 'handoverCash':
          aVal = a.actualHandoverCash;
          bVal = b.actualHandoverCash;
          break;
        default:
          aVal = a[sortField];
          bVal = b[sortField];
      }
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        const cmp = aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: 'base' });
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        const diff = aVal - bVal;
        return sortDirection === 'asc' ? diff : -diff;
      }
      return 0;
    });
  }, [records, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const paginatedRecords = useMemo(
    () => sortedRecords.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [sortedRecords, safePage, pageSize]
  );

  const renderSortableHeader = (
    field: DailySettlementSortField,
    label: string,
    align: 'left' | 'right' | 'center' = 'left'
  ) => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`px-2.5 py-3 whitespace-nowrap ${
          align === 'right' ? 'text-end' : align === 'center' ? 'text-center' : 'text-start'
        }`}
      >
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${
            align === 'right' ? 'ms-auto' : align === 'center' ? 'mx-auto' : ''
          }`}
          aria-label={isActive && sortDirection === 'asc' ? t('TABLE.SORT_DESC_ARIA', { label }) : t('TABLE.SORT_ASC_ARIA', { label })}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown
              className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0"
              size={14}
              aria-hidden="true"
            />
          )}
        </button>
      </th>
    );
  };

  if (records.length === 0) {
    return <AdminAccountsDailySettlementEmptyState onResetFilters={onResetFilters} />;
  }

  return (
    <div className="rounded-xl border border-border bg-card shadow-card overflow-hidden">
      {/* Mobile Card-Stack View (<768px) */}
      <div className="divide-y divide-border md:hidden">
        {paginatedRecords.map((record) => (
          <AdminAccountsDailySettlementMobileCard
            key={record.id}
            record={record}
            onApprove={onApprove}
            onFlag={onFlag}
            onViewDetail={onViewDetail}
          />
        ))}
      </div>

      {/* Desktop Table View (>=768px) */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full text-start text-sm border-collapse" aria-label={t('TITLE')}>
          <thead>
            <tr className="border-b border-border bg-surface-highlight text-xs font-semibold text-text-secondary uppercase tracking-wider">
              {renderSortableHeader('date', t('TABLE.DATE_SHIFT'))}
              {renderSortableHeader('branchName', t('TABLE.BRANCH'))}
              {renderSortableHeader('managerName', t('TABLE.MANAGER'))}
              {renderSortableHeader('openingCash', t('TABLE.OPENING_CASH'), 'right')}
              {renderSortableHeader('collections', t('TABLE.COLLECTIONS'), 'right')}
              {renderSortableHeader('expenses', t('TABLE.EXPENSES'), 'right')}
              {renderSortableHeader('expectedCash', t('TABLE.EXPECTED_CASH'), 'right')}
              {renderSortableHeader('handoverCash', t('TABLE.HANDOVER_CASH'), 'right')}
              {renderSortableHeader('difference', t('TABLE.VARIANCE'), 'right')}
              {renderSortableHeader('status', t('TABLE.STATUS'), 'center')}
              <th scope="col" className="sticky end-0 z-10 bg-surface-highlight px-2.5 py-3 text-center whitespace-nowrap shadow-card">
                {t('TABLE.ACTIONS')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedRecords.map((record) => (
              <AdminAccountsDailySettlementTableRow
                key={record.id}
                record={record}
                onApprove={onApprove}
                onFlag={onFlag}
                onViewDetail={onViewDetail}
              />
            ))}
          </tbody>
        </table>
      </div>
      {records.length > 0 && (
        <AdminTablePagination
          page={safePage}
          pageSize={pageSize}
          totalCount={sortedRecords.length}
          onPageChange={setPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(0);
          }}
          id="admin-daily-settlement-page-size"
          labels={{
            showing: tOr('PAGINATION_SHOWING', 'Showing'),
            of: tOr('PAGINATION_OF', 'of'),
            results: tOr('PAGINATION_RESULTS', 'results'),
            rowsPerPage: tOr('PAGINATION_ROWS_PER_PAGE', 'Rows per page:'),
            previous: tOr('PAGINATION_PREVIOUS', 'Previous'),
            next: tOr('PAGINATION_NEXT', 'Next'),
            page: tOr('PAGINATION_PAGE', 'Page'),
          }}
        />
      )}
    </div>
  );
}

export default AdminAccountsDailySettlementTable;
