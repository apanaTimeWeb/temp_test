// components/AdminAccountsDailySettlementTable.tsx
'use client';
import AdminAccountsDailySettlementEmptyState from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementEmptyState';
import { AdminAccountsDailySettlementTableRow } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementTableRow';
import type { DailySettlementRecord } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/types/AdminAccountsDailySettlementTypes';
import { formatPaiseToRupees, formatSettlementDate } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { printDailySettlementVoucher } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementPrintVoucher';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { displayValue } from '@/lib/display_value';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Printer, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo,useState } from 'react';

interface Props {
  records: DailySettlementRecord[];
  onApprove: (record: DailySettlementRecord) => void;
  onFlag: (record: DailySettlementRecord) => void;
  onResetFilters: () => void;
}

export function AdminAccountsDailySettlementTable({
  records,
  onApprove,
  onFlag,
  onResetFilters,
}: Props) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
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

  const paginatedRecords = useMemo(
    () => sortedRecords.slice(page * pageSize, (page + 1) * pageSize),
    [sortedRecords, page, pageSize]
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
        className={`px-4 py-3.5 whitespace-nowrap ${
          align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
        }`}
      >
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${
            align === 'right' ? 'ml-auto' : align === 'center' ? 'mx-auto' : ''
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
    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
      {/* Mobile Card-Stack View (<768px) */}
      <div className="divide-y divide-border md:hidden">
        {paginatedRecords.map((record) => (
          <div key={record.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-sm text-text-primary">{displayValue(record.branchName)}</p>
                <p className="text-xs text-text-secondary">
                  {formatSettlementDate(record.date)} · {displayValue(record.shiftName)}
                </p>
                <p className="text-xs text-text-secondary">{displayValue(record.managerName)}</p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  record.status === 'APPROVED'
                    ? 'border-success bg-success-bg text-success-text'
                    : record.status === 'DISCREPANCY_FLAGGED'
                      ? 'border-danger bg-danger-bg text-danger-text'
                      : 'border-warning bg-warning-bg text-warning-text'
                }`}
              >
                {t(`STATUS.${record.status}`)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-text-secondary">{t('TABLE.OPENING_CASH')}</span>
                <p className="font-mono text-text-primary">{formatPaiseToRupees(record.openingCash)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('TABLE.COLLECTIONS')}</span>
                <p className="font-mono text-text-primary">
                  {formatPaiseToRupees(record.cashCollected)} / {formatPaiseToRupees(record.upiCollected)}
                </p>
              </div>
              <div>
                <span className="text-text-secondary">{t('TABLE.EXPENSES')}</span>
                <p className="font-mono text-text-primary">{formatPaiseToRupees(record.expensesPaid)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('TABLE.VARIANCE')}</span>
                <p className={`font-mono font-semibold ${record.difference < 0 ? 'text-danger-text' : record.difference > 0 ? 'text-success-text' : 'text-text-secondary'}`}>
                  {record.difference > 0 ? '+' : ''}{formatPaiseToRupees(record.difference)}
                </p>
              </div>
              <div>
                <span className="text-text-secondary">{t('TABLE.EXPECTED_CASH')}</span>
                <p className="font-mono font-medium text-text-primary">{formatPaiseToRupees(record.expectedClosingCash)}</p>
              </div>
              <div>
                <span className="text-text-secondary">{t('TABLE.HANDOVER_CASH')}</span>
                <p className="font-mono font-semibold text-text-primary">{formatPaiseToRupees(record.actualHandoverCash)}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {record.status === 'PENDING_APPROVAL' && (
                <>
                  <button
                    type="button"
                    onClick={() => onApprove(record)}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-success px-3 py-2 text-xs font-semibold text-on-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ACTIONS.APPROVE_CLEAR')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onFlag(record)}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('ACTIONS.FLAG_DISCREPANCY')}</span>
                  </button>
                </>
              )}
              {record.status === 'DISCREPANCY_FLAGGED' && (
                <button
                  type="button"
                  onClick={() => onApprove(record)}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-warning bg-warning-bg px-3 py-2 text-xs font-semibold text-warning-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('REAUDIT_CLEAR')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => printDailySettlementVoucher(record)}
                aria-label={t('PRINT_VOUCHER_ARIA', { branch: displayValue(record.branchName), date: record.date })}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View (>=768px) */}
      <div className="hidden md:block w-full overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse" aria-label={t('TITLE')}>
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
              <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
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
              />
            ))}
          </tbody>
        </table>
      </div>
      {records.length > 0 && (
        <AdminTablePagination
          page={page}
          pageSize={pageSize}
          totalCount={sortedRecords.length}
          onPageChange={setPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(0);
          }}
          id="admin-daily-settlement-page-size"
        />
      )}
    </div>
  );
}

export default AdminAccountsDailySettlementTable;
