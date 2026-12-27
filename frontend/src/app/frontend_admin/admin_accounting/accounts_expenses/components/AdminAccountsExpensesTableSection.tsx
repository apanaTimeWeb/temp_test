'use client';
// RESPONSIBILITY: AdminAccountsExpensesTableSection component owned by admin_accounting; responsibility folder: admin_accounts_expenses_sections.

import { resolveExpenseAutoApprovalLimitMinor } from '@/app/frontend_admin/admin_accounting/accounts_expenses/constants/admin_accounts_expenses.constants';
import type { AdminAccountingExpense } from '@/app/frontend_admin/admin_accounting/accounts_expenses/schemas/AdminAccountsExpensesSchemas';
import type { AdminAccountsExpensesTableSectionProps } from '@/app/frontend_admin/admin_accounting/accounts_expenses/types/AdminAccountsExpensesComponentTypes';
import { formatAdminAccountingCurrency } from '@/app/frontend_admin/admin_accounting/accounts_expenses/utils/AdminAccountsExpensesFormatCurrency';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import { DataGrid, type DataGridCellParams, type DataGridColumn } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { displayValue } from '@/lib/display_value';
import { Building2, Check, CheckCircle2, Clock, Eye, Trash2, User, X, XCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

const CATEGORY_TRANSLATION_KEY = {
  Electricity: 'CATEGORY_ELECTRICITY', Utilities: 'CATEGORY_UTILITIES', Maintenance: 'CATEGORY_MAINTENANCE',
  Stationery: 'CATEGORY_STATIONERY', Internet: 'CATEGORY_INTERNET',
  Cleaning: 'CATEGORY_CLEANING', Salary: 'CATEGORY_SALARY',
  Rent: 'CATEGORY_RENT', Miscellaneous: 'CATEGORY_MISCELLANEOUS',
} as const;

const STATUS_BADGE_MAP = {
  PENDING_APPROVAL: { cls: 'border-warning bg-warning-bg text-warning-text', Icon: Clock, key: 'STATUS_PENDING' },
  APPROVED: { cls: 'border-success bg-success-bg text-success-text', Icon: CheckCircle2, key: 'STATUS_APPROVED' },
  REJECTED: { cls: 'border-danger bg-danger-bg text-danger-text', Icon: XCircle, key: 'STATUS_REJECTED' },
} as const;

function ExpenseStatusBadge({ status, t }: { status: string; t: (key: string) => string }) {
  const cfg = STATUS_BADGE_MAP[status as keyof typeof STATUS_BADGE_MAP];
  if (!cfg) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-xs font-semibold text-text-secondary">
        <Clock className="h-3 w-3" aria-hidden="true" />
        <span>{displayValue(status)}</span>
      </span>
    );
  }
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${cfg.cls}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{t(cfg.key)}</span>
    </span>
  );
}

function ExpenseActionButtons({
  expense,
  canMutate,
  t,
  onRequestApprove,
  onRequestReject,
  onRequestDelete,
  onViewVoucher,
  showVoucher,
}: {
  expense: AdminAccountingExpense;
  canMutate: boolean;
  t: (key: string, vars?: Record<string, string>) => string;
  onRequestApprove?: (item: AdminAccountingExpense) => void;
  onRequestReject?: (item: AdminAccountingExpense) => void;
  onRequestDelete: (item: AdminAccountingExpense) => void;
  onViewVoucher?: (item: AdminAccountingExpense) => void;
  showVoucher?: boolean;
}) {
  const isPending = (expense.status ?? 'APPROVED') === 'PENDING_APPROVAL';
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {showVoucher && onViewVoucher && (
        <button type="button" onClick={() => onViewVoucher(expense)} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('VIEW_SHORT')}</span>
        </button>
      )}
      {isPending && onRequestApprove && (
        <button type="button" onClick={(e) => { e.stopPropagation(); onRequestApprove(expense); }} title={t('APPROVE')} aria-label={t('APPROVE')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-success p-1.5 text-on-success shadow-card hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-transform motion-safe:hover:scale-105">
          <Check className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      {isPending && onRequestReject && (
        <button type="button" onClick={(e) => { e.stopPropagation(); onRequestReject(expense); }} title={t('REJECT')} aria-label={t('REJECT')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg p-1.5 text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-transform motion-safe:hover:scale-105">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        data-testid={showVoucher ? undefined : `admin_accounting-expenses-delete-${expense.id}`}
        aria-label={t('DELETE_EXPENSE', { description: expense.description })}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg p-1.5 text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-opacity"
        disabled={!canMutate}
        title={!canMutate ? t('DELETE_BLOCKED') : undefined}
        onClick={(e) => { e.stopPropagation(); onRequestDelete(expense); }}
      >
        <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}

const safeCatHex = (hex?: string | null) => (hex && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex) ? hex : undefined);

export function AdminAccountsExpensesTableSection({
  expenses,
  categoryColorsByName,
  onRequestDelete,
  onRequestApprove,
  onRequestReject,
  onViewVoucher,
  canMutate,
}: AdminAccountsExpensesTableSectionProps) {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-accounting-admin-accounting-expenses-table-section-1-page', 0);
  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');

  const columnDefs = useMemo<DataGridColumn<AdminAccountingExpense>[]>(() => [
    { field: 'date', headerName: t('DATE'), width: 92, sortable: true },
    {
      field: 'branchName',
      headerName: t('BRANCH'),
      width: 120,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => (
        <div className="flex min-w-0 items-center gap-1">
          <Building2 className="h-3.5 w-3.5 text-text-secondary shrink-0" aria-hidden="true" />
          <span className="truncate font-semibold text-text-primary text-xs" title={displayValue(params.data.branchName)}>{displayValue(params.data.branchName)}</span>
        </div>
      ),
    },
    {
      field: 'category',
      headerName: t('CATEGORY'),
      width: 112,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const value = String(params.value ?? '—');
        const key = CATEGORY_TRANSLATION_KEY[value as keyof typeof CATEGORY_TRANSLATION_KEY];
        const dotColor = safeCatHex(params.data.categoryColor ?? categoryColorsByName?.[value.toLowerCase()]);
        return (
          <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs font-medium bg-surface-highlight text-text-primary truncate">
            {dotColor && <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} aria-hidden="true" />}
            {key ? t(key) : value}
          </span>
        );
      },
    },
    {
      field: 'description',
      headerName: t('DESCRIPTION'),
      minWidth: 170,
      flex: 1,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => (
        <div className="flex flex-col py-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-text-primary text-xs sm:text-sm">{params.data.description}</span>
            {params.data.isPettyCashRequest && <span className="rounded bg-warning-bg border border-warning px-1.5 py-0.5 text-xs font-bold text-warning-text">{t('PETTY_CASH_BADGE')}</span>}
            {params.data.vendorName && <span className="rounded bg-primary-subtle border border-border-focus px-1.5 py-0.5 text-xs font-medium text-primary-text">{params.data.vendorName}</span>}
          </div>
          {params.data.notes && <span className="text-xs text-text-secondary truncate max-w-xs mt-0.5" title={params.data.notes}>{params.data.notes}</span>}
          {params.data.rejectionReason && <span className="text-xs text-danger-text font-medium mt-0.5">{t('REASON_PREFIX')} {params.data.rejectionReason}</span>}
        </div>
      ),
    },
    {
      field: 'amount',
      headerName: t('AMOUNT'),
      width: 122,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const minorAmount = Number(params.value ?? 0);
        const rowCurrency = params.data.currency ?? 'INR';
        const limitMinor = resolveExpenseAutoApprovalLimitMinor(rowCurrency);
        const formattedLimit = formatAdminAccountingCurrency(limitMinor, locale, rowCurrency);
        const isHighValue = limitMinor === 0 || minorAmount > limitMinor;
        return (
          <div className="flex flex-col">
            <span className="font-mono text-sm font-bold text-text-primary">{formatAdminAccountingCurrency(minorAmount, locale, rowCurrency)}</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs uppercase font-semibold text-text-secondary">{params.data.mode}</span>
              {isHighValue && (
                <span className="inline-flex items-center rounded bg-warning-bg border border-warning px-1 py-0.5 text-xs font-bold text-warning-text" title={limitMinor === 0 ? t('MANUAL_APPROVAL_BADGE') : t('HIGH_VALUE_TOOLTIP', { limit: formattedLimit })}>
                  {limitMinor === 0 ? t('MANUAL_APPROVAL_BADGE') : `> ${formattedLimit}`}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      field: 'status',
      headerName: t('STATUS'),
      width: 118,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => <ExpenseStatusBadge status={params.data.status ?? 'APPROVED'} t={t} />,
    },
    {
      field: 'requestedBy',
      headerName: t('REQUESTED_BY'),
      width: 120,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const name = displayValue(params.data.requestedBy ?? params.data.paidBy);
        return (
          <div className="flex min-w-0 items-center gap-1">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-highlight text-text-secondary border border-border shrink-0">
              <User className="h-3 w-3" aria-hidden="true" />
            </div>
            <span className="text-xs font-medium text-text-primary truncate" title={name}>{name}</span>
          </div>
        );
      },
    },
    {
      field: 'receiptUrl',
      headerName: typeof t.has === 'function' && t.has('VOUCHER') ? t('VOUCHER') : 'Bill / Slip',
      width: 78,
      sortable: false,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => (
        <button type="button" onClick={(e) => { e.stopPropagation(); if (onViewVoucher) onViewVoucher(params.data); }} title={t('VIEW_VOUCHER')} className="inline-flex min-h-11 items-center gap-1 justify-center rounded-lg border border-border bg-card px-2 py-1 text-xs font-semibold text-primary-text hover:bg-surface-hover hover:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('VIEW_SHORT')}</span>
        </button>
      ),
    },
    {
      headerName: t('ACTIONS'),
      width: 156,
      minWidth: 156,
      pinned: 'right',
      sortable: false,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => (
        <ExpenseActionButtons expense={params.data} canMutate={canMutate} t={t} onRequestApprove={onRequestApprove} onRequestReject={onRequestReject} onRequestDelete={onRequestDelete} />
      ),
    },
  ], [locale, categoryColorsByName, onRequestDelete, onRequestApprove, onRequestReject, onViewVoucher, canMutate, t]);

  const gridRows = useMemo(
    () => expenses.map((e) => ({ ...e, requestedBy: e.requestedBy ?? e.paidBy })),
    [expenses],
  );

  return (
    <section aria-label={t('TABLE_ARIA')} className="rounded-xl border border-border bg-card shadow-card p-4">
      {expenses.length === 0 ? (
        <div role="status" aria-live="polite" className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-12 text-center">
          <p className="font-medium text-text-primary">{t('NO_EXPENSES')}</p>
          <p className="mt-1 text-sm text-text-secondary">{t('EMPTY_DESCRIPTION')}</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden" aria-label={t('MOBILE_CARD_LIST_ARIA')}>
            {expenses.slice(urlTablePage0 * 10, (urlTablePage0 + 1) * 10).map((expense) => {
              const catKey = CATEGORY_TRANSLATION_KEY[expense.category as keyof typeof CATEGORY_TRANSLATION_KEY];
              return (
                <article key={expense.backendId ?? String(expense.id)} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary break-words">{expense.description}</p>
                      <p className="mt-0.5 text-xs text-text-secondary">{expense.date} · {displayValue(expense.branchName)}</p>
                    </div>
                    <span className="font-mono text-sm font-bold text-text-primary shrink-0">{formatAdminAccountingCurrency(expense.amount, locale, expense.currency ?? 'INR')}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-0.5 font-medium bg-card text-text-primary">{safeCatHex(expense.categoryColor ?? categoryColorsByName?.[expense.category.toLowerCase()]) && <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: safeCatHex(expense.categoryColor ?? categoryColorsByName?.[expense.category.toLowerCase()]) }} aria-hidden="true" />}{catKey ? t(catKey) : expense.category}</span>
                    <span className="uppercase font-semibold text-text-secondary">{expense.mode}</span>
                    {expense.isPettyCashRequest && <span className="rounded bg-warning-bg border border-warning px-1.5 py-0.5 font-bold text-warning-text">{t('PETTY_CASH_BADGE')}</span>}
                    {expense.vendorName && <span className="rounded bg-primary-subtle border border-border-focus px-1.5 py-0.5 font-medium text-primary-text">{expense.vendorName}</span>}
                    {(() => { const rc = expense.currency ?? 'INR'; const lm = resolveExpenseAutoApprovalLimitMinor(rc); return (lm === 0 || expense.amount > lm) ? <span className="rounded bg-warning-bg border border-warning px-1.5 py-0.5 font-bold text-warning-text">{lm === 0 ? t('MANUAL_APPROVAL_BADGE') : `> ${formatAdminAccountingCurrency(lm, locale, rc)}`}</span> : null; })()}
                    <ExpenseStatusBadge status={expense.status ?? 'APPROVED'} t={t} />
                  </div>
                  {expense.notes && <p className="text-xs text-text-secondary break-words">{expense.notes}</p>}
                  {expense.rejectionReason && <p className="text-xs text-danger-text font-medium break-words">{t('REASON_PREFIX')} {expense.rejectionReason}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                    <span className="text-text-secondary truncate">{t('REQUESTED_BY')}: <strong className="text-text-primary">{displayValue(expense.requestedBy ?? expense.paidBy)}</strong></span>
                    <ExpenseActionButtons expense={expense} canMutate={canMutate} t={t} onRequestApprove={onRequestApprove} onRequestReject={onRequestReject} onRequestDelete={onRequestDelete} onViewVoucher={onViewVoucher} showVoucher />
                  </div>
                </article>
              );
            })}
            {expenses.length > 10 && (
              <div className="flex items-center justify-between pt-2">
                <button type="button" disabled={urlTablePage0 === 0} onClick={() => setUrlTablePage0(Math.max(0, urlTablePage0 - 1))} aria-label={t('PREVIOUS_PAGE')} className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">&larr;</button>
                <span className="text-xs text-text-secondary">{urlTablePage0 + 1} / {Math.ceil(expenses.length / 10)}</span>
                <button type="button" disabled={(urlTablePage0 + 1) * 10 >= expenses.length} onClick={() => setUrlTablePage0(urlTablePage0 + 1)} aria-label={t('NEXT_PAGE')} className="min-h-11 min-w-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">&rarr;</button>
              </div>
            )}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <DataGrid rowData={gridRows} columnDefs={columnDefs} getRowId={(row) => row.backendId ?? String(row.id)} rowHeight={56} pagination pageSize={10} page={urlTablePage0} onPageChange={setUrlTablePage0} />
          </div>
        </>
      )}
    </section>
  );
}

export default AdminAccountsExpensesTableSection;
export type { AdminAccountsExpensesTableSectionProps };
