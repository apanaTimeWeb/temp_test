'use client';
// Responsibility: Presentational table for Admin Finance Referrals ranking, sorting, and pagination.

import { AdminFinanceReferralsDeleteButton } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsDeleteButton';
import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import { formatAdminFinanceCurrency } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/AdminFinanceReferralsFormat';
import { AdminTablePagination } from '@/app/frontend_admin/components/ui/table/AdminTablePagination';
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Receipt, Wallet } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type ReferralsSortField = 'name' | 'referredCount' | 'bonusEarned' | 'redeemed' | 'balance';

interface AdminFinanceReferralsTableProps {
  paginatedReferrers: AdminFinanceDemoReferrer[];
  filteredCount: number;
  page: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newSize: number) => void;
  isLoading: boolean;
  sortField: ReferralsSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: ReferralsSortField) => void;
  expandedId: number | null;
  onToggleExpand: (id: number | null) => void;
  onRedeem?: (referrer: AdminFinanceDemoReferrer) => void;
  onViewVoucher?: (referrer: AdminFinanceDemoReferrer) => void;
  onDelete?: (referrer: AdminFinanceDemoReferrer) => void;
  isDeleting?: boolean;
}

export function AdminFinanceReferralsTable({
  paginatedReferrers,
  filteredCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading,
  sortField,
  sortDirection,
  onToggleSort,
  expandedId,
  onToggleExpand, onRedeem, onViewVoucher, onDelete, isDeleting = false,
}: AdminFinanceReferralsTableProps) {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');

  const renderSortableHeader = (field: ReferralsSortField, label: string, align: 'left' | 'right' | 'center' = 'left') => {
    const isActive = sortField === field;
    return (
      <th
        scope="col"
        aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-3 px-4 whitespace-nowrap ${align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1 cursor-pointer ${align === 'right' ? 'ml-auto' : align === 'center' ? 'mx-auto' : ''}`}
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            ) : (
              <ArrowDown className="text-primary-text font-bold shrink-0" size={14} aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" size={14} aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:hidden" aria-label={t('TITLE')}>
        {isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={`mobile-skel-${idx + 1}`} className="h-36 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
          ))
        ) : filteredCount === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary-text">👥</div>
            <p className="text-base font-semibold text-text-primary">{t('EMPTY')}</p>
          </div>
        ) : (
          paginatedReferrers.map((r, idx) => {
            const globalIndex = page * pageSize + idx;
            const isExpanded = expandedId === r.id;
            return (
              <article key={`mobile-${r.id}`} className="rounded-xl border border-border bg-card p-4 shadow-card space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-text-primary">{r.name}</div>
                    <div className="font-mono text-xs text-text-secondary">{r.smartId}</div>
                  </div>
                  <span className="inline-flex items-center justify-center rounded-full border border-border bg-surface-highlight px-2.5 py-0.5 text-xs font-bold text-text-primary">
                    #{globalIndex + 1}
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-text-secondary">{t('REFERRED_COUNT')}</dt>
                    <dd className="font-bold text-text-primary">{r.referredNames.length}</dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">{t('BONUS_EARNED')}</dt>
                    <dd className="font-bold text-success-text">{formatAdminFinanceCurrency(r.bonusEarned, r.currency ?? 'INR')}</dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">{t('REDEEMED')}</dt>
                    <dd className="font-mono text-text-primary">{formatAdminFinanceCurrency(r.redeemed, r.currency ?? 'INR')}</dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">{t('BALANCE')}</dt>
                    <dd className="font-bold text-text-primary">{formatAdminFinanceCurrency(r.balance, r.currency ?? 'INR')}</dd>
                  </div>
                </dl>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => onToggleExpand(isExpanded ? null : r.id)}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border-focus bg-primary-subtle px-3 text-xs font-semibold text-primary-text cursor-pointer"
                  >
                    {isExpanded ? '▲' : '▼'} {t(isExpanded ? 'COLLAPSE_STUDENTS' : 'EXPAND_STUDENTS')} ({r.referredNames.length})
                  </button>
                  {r.redeemed > 0 && onViewVoucher ? (
                    <button
                      type="button"
                      onClick={() => onViewVoucher(r)}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg border border-border-focus bg-primary-subtle px-3 text-xs font-semibold text-primary-text cursor-pointer"
                    >
                      <Receipt size={14} aria-hidden="true" />
                      <span>{t('VOUCHER')}</span>
                    </button>
                  ) : null}
                  {r.balance > 0 ? (
                    <button type="button" onClick={() => onRedeem?.(r)} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg border border-success bg-success-bg px-3 text-xs font-semibold text-success-text cursor-pointer">
                      <Wallet size={14} aria-hidden="true" /><span>{t('REDEEM')}</span>
                    </button>
                  ) : null}
                  <AdminFinanceReferralsDeleteButton referrer={r} disabled={isDeleting} onDelete={onDelete} testId={`admin_finance-referral-m-delete-${r.id}`} />
                </div>
                {isExpanded ? (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {r.referredNames.map((name: string, nameIdx: number) => (
                      <span key={`${r.id}-${name}-${nameIdx}`} className="inline-flex min-h-6 items-center rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text">
                        {name}
                      </span>
                    ))}
                  </div>
                ) : null}
              </article>
            );
          })
        )}
      </div>

      <div className="hidden md:block w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-card overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="h-12 bg-surface-highlight uppercase text-xs text-text-secondary font-semibold border-b border-border">
            <th className="text-left py-3 px-4">{t('RANK')}</th>
            {renderSortableHeader('name', t('REFERRER'))}
            <th className="text-left py-3 px-4">{t('REFERRED_STUDENTS')}</th>
            {renderSortableHeader('referredCount', t('REFERRED_COUNT'), 'center')}
            {renderSortableHeader('bonusEarned', t('BONUS_EARNED'), 'right')}
            {renderSortableHeader('redeemed', t('REDEEMED'), 'right')}
            {renderSortableHeader('balance', t('BALANCE'), 'right')}
            <th className="text-right py-3 px-4">{t('ACTIONS')}</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <tr key={`skeleton-${i + 1}`} className="h-12 border-b border-border text-text-primary">
                {Array.from({ length: 8 }).map((_, j) => (
                  <td key={`skeleton-cell-${j + 1}`} className="py-3 px-4">
                    <div className="motion-safe:animate-pulse rounded-sm bg-skeleton-base h-4 w-16" />
                  </td>
                ))}
              </tr>
            ))
          ) : filteredCount === 0 ? (
            <tr>
              <td colSpan={8}>
                <div data-testid="admin_finance-page-state-001" className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card p-6 text-center">
                  <div data-testid="admin_finance-page-state-002" className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-subtle text-primary-text">👥</div>
                  <p data-testid="admin_finance-page-state-003" className="text-base font-semibold text-text-primary">{t('EMPTY')}</p>
                </div>
              </td>
            </tr>
          ) : (
            paginatedReferrers.map((r, idx) => {
              const globalIndex = page * pageSize + idx;
              const isExpanded = expandedId === r.id;
              return (
                <tr key={r.id} className="h-12 border-b border-border text-text-primary motion-safe:transition-colors hover:bg-surface-hover even:bg-surface-zebra">
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-bold ${
                      globalIndex === 0
                        ? 'bg-warning-bg text-warning-text border border-warning'
                        : globalIndex <= 2
                          ? 'bg-surface-highlight text-text-primary border border-border'
                          : 'text-text-secondary font-mono'
                    }`}>
                      #{globalIndex + 1}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-sm font-semibold text-text-primary">{r.name}</div>
                    <div className="text-xs text-text-secondary font-mono">{r.smartId}</div>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      data-testid={`admin_finance-referral-expand-${r.id}`}
                      aria-expanded={isExpanded}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-border-focus bg-primary-subtle px-2.5 py-1 text-xs font-semibold text-primary-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                      onClick={() => onToggleExpand(isExpanded ? null : r.id)}
                    >
                      {isExpanded ? '▲' : '▼'} {t(isExpanded ? 'COLLAPSE_STUDENTS' : 'EXPAND_STUDENTS')} ({r.referredNames.length})
                    </button>
                    {isExpanded && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {r.referredNames.map((name: string, nameIdx: number) => (
                          <span data-testid={`admin_finance-referral-student-${r.id}-${nameIdx}`} key={`${r.id}-${name}-${nameIdx}`} className="inline-flex min-h-6 items-center gap-1 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold capitalize whitespace-nowrap text-primary-text">
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-sm text-text-primary font-mono">{r.referredNames.length}</td>
                  <td className="py-3 px-4 text-right text-success-text font-bold font-mono">{formatAdminFinanceCurrency(r.bonusEarned, r.currency ?? 'INR')}</td>
                  <td className="py-3 px-4 text-right text-sm text-text-primary font-mono">{formatAdminFinanceCurrency(r.redeemed, r.currency ?? 'INR')}</td>
                  <td className="py-3 px-4 text-right font-bold text-sm text-text-primary font-mono">{formatAdminFinanceCurrency(r.balance, r.currency ?? 'INR')}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {r.redeemed > 0 && onViewVoucher && (
                        <button
                          type="button"
                          onClick={() => onViewVoucher(r)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border-focus bg-primary-subtle hover:opacity-90 px-2.5 py-1 text-xs font-semibold text-primary-text motion-safe:transition-opacity shadow-card cursor-pointer"
                          title="View & Print Payout Voucher / Credit Note"
                          aria-label={`View payout voucher for ${r.name}`}
                        >
                          <Receipt size={12} strokeWidth={2} aria-hidden="true" />
                          <span>{t('VOUCHER')}</span>
                        </button>
                      )}
                      {r.balance > 0 ? (
                        <button type="button" onClick={() => onRedeem?.(r)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-success bg-success-bg hover:opacity-90 px-3 py-1 text-xs font-semibold text-success-text motion-safe:transition-opacity shadow-card cursor-pointer" title="Disburse / Redeem Referral Bonus" aria-label={`Redeem referral bonus for ${r.name}`}>
                          <Wallet size={12} strokeWidth={2.5} aria-hidden="true" /><span>{t('REDEEM')}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-highlight px-2 py-0.5 text-xs font-medium text-text-secondary">
                          <CheckCircle2 size={11} className="text-success-text" aria-hidden="true" /> {t('SETTLED')}
                        </span>
                      )}
                      <AdminFinanceReferralsDeleteButton referrer={r} disabled={isDeleting} onDelete={onDelete} testId={`admin_finance-referral-delete-${r.id}`} />
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
      </div>
      {filteredCount > 0 && (
        <AdminTablePagination page={page} pageSize={pageSize} totalCount={filteredCount} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />
      )}
    </div>
  );
}
