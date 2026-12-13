'use client';
// RESPONSIBILITY: AdminAccountsExpensesTableSection component owned by admin_accounting; responsibility folder: admin_accounts_expenses_sections.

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
  Electricity: 'CATEGORY_ELECTRICITY',
  Maintenance: 'CATEGORY_MAINTENANCE',
  Stationery: 'CATEGORY_STATIONERY',
  Internet: 'CATEGORY_INTERNET',
  Cleaning: 'CATEGORY_CLEANING',
  Salary: 'CATEGORY_SALARY',
  Rent: 'CATEGORY_RENT',
  Miscellaneous: 'CATEGORY_MISCELLANEOUS',
} as const;

export function AdminAccountsExpensesTableSection({
  expenses,
  onRequestDelete,
  onRequestApprove,
  onRequestReject,
  onViewVoucher,
  canMutate,
}: AdminAccountsExpensesTableSectionProps) {
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>(
    'admin-accounting-admin-accounting-expenses-table-section-1-page',
    0
  );

  const locale = useLocale();
  const t = useTranslations('ADMIN_ACCOUNTING.EXPENSES');

  const columnDefs = useMemo<DataGridColumn<AdminAccountingExpense>[]>(() => [
    { field: 'date', headerName: t('DATE'), width: 105, sortable: true },
    {
      field: 'branchName',
      headerName: t('BRANCH'),
      width: 150,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => (
        <div className="flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-text-secondary shrink-0" aria-hidden="true" />
          <span className="font-semibold text-text-primary text-xs">{displayValue(params.data.branchName)}</span>
        </div>
      ),
    },
    {
      field: 'category',
      headerName: t('CATEGORY'),
      width: 130,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const value = String(params.value ?? '—');
        const key = CATEGORY_TRANSLATION_KEY[value as keyof typeof CATEGORY_TRANSLATION_KEY];
        return (
          <span className="inline-flex items-center rounded-md border border-border px-2.5 py-1 text-xs font-medium bg-surface-highlight text-text-primary">
            {key ? t(key) : value}
          </span>
        );
      },
    },
    {
      field: 'description',
      headerName: t('DESCRIPTION'),
      minWidth: 230,
      flex: 1,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => (
        <div className="flex flex-col py-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-text-primary text-xs sm:text-sm">{params.data.description}</span>
            {params.data.isPettyCashRequest && (
              <span className="rounded bg-warning-bg border border-warning px-1.5 py-0.5 text-xs font-bold text-warning-text">
                Petty Cash
              </span>
            )}
            {params.data.vendorName && (
              <span className="rounded bg-primary-subtle border border-border-focus px-1.5 py-0.5 text-xs font-medium text-primary">
                {params.data.vendorName}
              </span>
            )}
          </div>
          {params.data.notes && (
            <span className="text-xs text-text-secondary truncate max-w-sm mt-0.5" title={params.data.notes}>
              {params.data.notes}
            </span>
          )}
          {params.data.rejectionReason && (
            <span className="text-xs text-danger-text font-medium mt-0.5">
              Reason: {params.data.rejectionReason}
            </span>
          )}
        </div>
      ),
    },
    {
      field: 'amount',
      headerName: t('AMOUNT'),
      width: 140,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const minorAmount = Number(params.value ?? 0);
        const isHighValue = minorAmount > 200000;
        return (
          <div className="flex flex-col">
            <span className="font-mono text-sm font-bold text-text-primary">
              {formatAdminAccountingCurrency(minorAmount, locale)}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs uppercase font-semibold text-text-secondary">{params.data.mode}</span>
              {isHighValue && (
                <span className="inline-flex items-center rounded bg-warning-bg border border-warning px-1 py-0.2 text-[9px] font-bold text-warning-text" title={`High value (> ${formatAdminAccountingCurrency(200000, locale)}) - requires Admin approval`}>
                  &gt; {formatAdminAccountingCurrency(200000, locale)}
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
      width: 145,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const status = params.data.status ?? 'APPROVED';
        if (status === 'PENDING_APPROVAL') {
          return (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-warning bg-warning-bg px-2.5 py-0.5 text-xs font-semibold text-warning-text">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{t('STATUS_PENDING')}</span>
            </span>
          );
        }
        if (status === 'APPROVED') {
          return (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success bg-success-bg px-2.5 py-0.5 text-xs font-semibold text-success-text">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              <span>{t('STATUS_APPROVED')}</span>
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-danger bg-danger-bg px-2.5 py-0.5 text-xs font-semibold text-danger-text">
            <XCircle className="h-3 w-3" aria-hidden="true" />
            <span>{t('STATUS_REJECTED')}</span>
          </span>
        );
      },
    },
    {
      field: 'paidBy',
      headerName: t('REQUESTED_BY') ?? t('PAID_BY'),
      width: 160,
      sortable: true,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const name = displayValue(params.data.requestedBy ?? params.data.paidBy);
        return (
          <div className="flex items-center gap-1.5">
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
      headerName: t('VOUCHER') ?? 'Bill / Slip',
      width: 95,
      sortable: false,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onViewVoucher) onViewVoucher(params.data);
          }}
          title={t('VIEW_VOUCHER')}
          className="inline-flex min-h-11 items-center gap-1 justify-center rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-primary hover:bg-surface-hover hover:border-border-focus motion-safe:transition-colors"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('VIEW_SHORT')}</span>
        </button>
      ),
    },
    {
      headerName: t('ACTIONS'),
      width: 140,
      sortable: false,
      cellRenderer: (params: DataGridCellParams<AdminAccountingExpense>) => {
        const isPending = params.data.status === 'PENDING_APPROVAL';
        return (
          <div className="inline-flex items-center gap-1.5">
            {isPending && onRequestApprove && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onRequestApprove(params.data); }}
                title={t('APPROVE')}
                className="inline-flex items-center justify-center rounded-lg bg-success hover:opacity-90 p-1.5 text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success min-h-11 min-w-11 motion-safe:transition-transform motion-safe:hover:scale-105"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {isPending && onRequestReject && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onRequestReject(params.data); }}
                title={t('REJECT')}
                className="inline-flex items-center justify-center rounded-lg border border-danger bg-danger-bg hover:opacity-90 p-1.5 text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger min-h-11 min-w-11 motion-safe:transition-transform motion-safe:hover:scale-105"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              data-testid={`admin_accounting-expenses-delete-${params.data.id}`}
              aria-label={t('DELETE_EXPENSE', { description: params.data.description })}
              className="inline-flex items-center justify-center rounded-lg border border-danger p-1.5 text-danger-text bg-danger-bg hover:opacity-90 min-h-11 min-w-11 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-opacity"
              disabled={!canMutate}
              title={!canMutate ? t('DELETE_BLOCKED') : undefined}
              onClick={(event) => { event.stopPropagation(); onRequestDelete(params.data); }}
            >
              <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        );
      },
    },
  ], [locale, onRequestDelete, onRequestApprove, onRequestReject, onViewVoucher, canMutate, t]);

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
            {expenses.map((expense) => {
              const status = expense.status ?? 'APPROVED';
              const isPending = status === 'PENDING_APPROVAL';
              const catKey = CATEGORY_TRANSLATION_KEY[expense.category as keyof typeof CATEGORY_TRANSLATION_KEY];
              return (
                <article
                  key={expense.id}
                  className="rounded-xl border border-border bg-surface-highlight/40 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary break-words">{expense.description}</p>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {expense.date} · {displayValue(expense.branchName)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-text-primary shrink-0">
                      {formatAdminAccountingCurrency(expense.amount, locale)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center rounded-md border border-border px-2 py-0.5 font-medium bg-card text-text-primary">
                      {catKey ? t(catKey) : expense.category}
                    </span>
                    <span className="uppercase font-semibold text-text-secondary">{expense.mode}</span>
                    {status === 'PENDING_APPROVAL' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-warning bg-warning-bg px-2 py-0.5 font-semibold text-warning-text">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {t('STATUS_PENDING')}
                      </span>
                    ) : status === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-success bg-success-bg px-2 py-0.5 font-semibold text-success-text">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        {t('STATUS_APPROVED')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-danger-bg px-2 py-0.5 font-semibold text-danger-text">
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                        {t('STATUS_REJECTED')}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                    <span className="text-text-secondary truncate">
                      {t('REQUESTED_BY')}: <strong className="text-text-primary">{displayValue(expense.requestedBy ?? expense.paidBy)}</strong>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {onViewVoucher && (
                        <button
                          type="button"
                          onClick={() => onViewVoucher(expense)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-primary hover:bg-surface-hover"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('VIEW_SHORT')}</span>
                        </button>
                      )}
                      {isPending && onRequestApprove && (
                        <button
                          type="button"
                          onClick={() => onRequestApprove(expense)}
                          aria-label={t('APPROVE')}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-success text-on-primary hover:opacity-90"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      {isPending && onRequestReject && (
                        <button
                          type="button"
                          onClick={() => onRequestReject(expense)}
                          aria-label={t('REJECT')}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={t('DELETE_EXPENSE', { description: expense.description })}
                        disabled={!canMutate}
                        onClick={() => onRequestDelete(expense)}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text hover:opacity-90 disabled:opacity-50"
                      >
                        <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <DataGrid
              rowData={[...expenses]}
              columnDefs={columnDefs}
              rowHeight={56}
              pagination
              pageSize={10}
              page={urlTablePage0}
              onPageChange={setUrlTablePage0}
            />
          </div>
        </>
      )}
    </section>
  );
}

export default AdminAccountsExpensesTableSection;
export type { AdminAccountsExpensesTableSectionProps };
