'use client';
// RESPONSIBILITY: Owns the coupons page summary, KPI indicators, and explicit query result states.

import AdminMembersCouponsFlyerModal from '@/app/frontend_admin/admin_members/members_coupons/components/AdminMembersCouponsFlyerModal';
import type { AdminCouponsOverviewSectionProps } from '@/app/frontend_admin/admin_members/members_coupons/types/AdminMembersCouponsComponentTypes';
import {
  exportCouponsCsv,
  exportCouponsExcel,
  formatAdminCouponsDate,
  formatAdminCouponsDiscount,
} from '@/app/frontend_admin/admin_members/members_coupons/utils/adminMembersCouponsCsvExcel';
import { printCouponsRosterHtml } from '@/app/frontend_admin/admin_members/members_coupons/utils/adminMembersCouponsPrintHtml';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { useAdminApplicationInfrastructureUrlQueryState } from '@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState';
import AdminEmptyState from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveEmptyState';
import { DataGrid } from '@/app/frontend_admin/components/ui/data-grid/DataGrid';
import { displayValue } from '@/lib/display_value';
import { Download, FileSpreadsheet, Pencil, Plus, Power, Printer, Search, Tag, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

export { formatAdminCouponsDate, formatAdminCouponsDiscount };

type CouponStatusFilter = 'All' | 'Active' | 'Expired' | 'Exhausted' | 'Disabled';

const STATUS_FILTER_OPTIONS: readonly CouponStatusFilter[] = ['All', 'Active', 'Expired', 'Exhausted', 'Disabled'];

function parseStatusFilter(value: string): CouponStatusFilter {
  return STATUS_FILTER_OPTIONS.find((item) => item === value) ?? 'All';
}

/** Header, metrics, and results are one cohesive screen section; error/loading/empty states remain mutually exclusive. */
export default function AdminCouponsOverviewSection({ onCreateCoupon, onEditCoupon, onToggleCoupon, onDeleteCoupon, isMutating = false, coupons, columns, isError, isPending, onRetry, kpis }: AdminCouponsOverviewSectionProps) {
  const t = useTranslations('ADMIN_COUPONS');
  const locale = useLocale();
  const { branches } = useAdminBranch();
  const branchNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of branches) map.set(b.id.trim().toLowerCase(), b.name);
    return map;
  }, [branches]);
  const [urlTablePage0, setUrlTablePage0] = useAdminApplicationInfrastructureUrlQueryState<number>('admin-coupons-admin-coupons-results-section-1-page', 0);
  const [search, setSearch] = useAdminApplicationInfrastructureUrlQueryState<string>('q', '');
  const [statusFilter, setStatusFilter] = useAdminApplicationInfrastructureUrlQueryState<CouponStatusFilter>('status', 'All', {
    validValues: STATUS_FILTER_OPTIONS,
  });
  const [isFlyerModalOpen, setIsFlyerModalOpen] = useState(false);

  const filteredCoupons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coupons.filter((c) => {
      const matchesSearch =
        !q ||
        c.code.toLowerCase().includes(q) ||
        Boolean(c.branchApplicability && c.branchApplicability.toLowerCase().includes(q)) ||
        Boolean(c.status && c.status.toLowerCase().includes(q)) ||
        Boolean(c.type && c.type.toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [coupons, search, statusFilter]);

  const secondaryInactiveCount = (kpis?.disabled ?? 0) + (kpis?.exhausted ?? 0);
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback);
  const metrics = [
    { label: t('KPI_TOTAL_COUPONS'), value: kpis?.total ?? coupons.length, iconBox: 'bg-info-bg border-info text-info-text', strokeColor: 'var(--chart-info)', badgeBg: 'border-info bg-info-bg text-info-text', trend: tOr('KPI_SUB_ACTIVE_CATALOG', 'Active Catalog') },
    { label: t('KPI_ACTIVE'), value: kpis?.active ?? coupons.filter((coupon) => coupon.status === 'Active').length, iconBox: 'bg-success-bg border-success text-success-text', strokeColor: 'var(--chart-success)', badgeBg: 'border-success bg-success-bg text-success-text', trend: tOr('KPI_SUB_REDEEMABLE', 'Redeemable') },
    { label: t('KPI_EXPIRED'), value: kpis?.expired ?? coupons.filter((coupon) => coupon.status === 'Expired').length, iconBox: 'bg-danger-bg border-danger text-danger-text', strokeColor: 'var(--chart-danger)', badgeBg: 'border-danger bg-danger-bg text-danger-text', trend: secondaryInactiveCount > 0 ? tOr('KPI_DISABLED_EXHAUSTED_COUNT', `${kpis?.disabled ?? 0} Disabled · ${kpis?.exhausted ?? 0} Exhausted`, { disabled: kpis?.disabled ?? 0, exhausted: kpis?.exhausted ?? 0 }) : tOr('KPI_SUB_ARCHIVED', 'Archived') },
    { label: t('KPI_TOTAL_USES'), value: kpis?.totalUsed ?? (coupons.length > 0 && coupons.every((coupon) => typeof coupon.usedCount === 'number') ? coupons.reduce((sum, coupon) => sum + (coupon.usedCount ?? 0), 0) : '—'), iconBox: 'bg-warning-bg border-warning text-warning-text', strokeColor: 'var(--chart-warning)', badgeBg: 'border-warning bg-warning-bg text-warning-text', trend: tOr('KPI_SUB_TOTAL_REDEMPTIONS', 'Total Redemptions') },
  ];

  let results: React.ReactNode;
  if (isError) {
    results = (
      <section role="alert" className="rounded-2xl border border-danger bg-danger-bg p-6 text-danger-text">
        <p>{t('LOAD_ERROR')}</p>
        <button
          type="button"
          className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-danger px-3.5 py-2 text-xs font-semibold text-danger-text hover:opacity-90 cursor-pointer"
          onClick={onRetry}
        >
          {t('RETRY')}
        </button>
      </section>
    );
  } else if (isPending) {
    results = (
      <section role="status" aria-busy="true" aria-label={t('LOADING')} className="space-y-3 rounded-2xl border border-border bg-card p-5 md:p-6">
        <span className="sr-only">{t('LOADING')}</span>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={`coupon-skeleton-card-${index + 1}`} className="h-10 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="space-y-2 pt-3">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={`coupon-skeleton-row-${index + 1}`} className="h-11 rounded-xl bg-skeleton-highlight motion-safe:animate-pulse" />
          ))}
        </div>
      </section>
    );
  } else if (coupons.length === 0) {
    results = <AdminEmptyState showIcon={false} title={t('EMPTY_TITLE')} description={t('EMPTY_DESCRIPTION')} />;
  } else {
    const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / 25));
    const effectivePage = Math.min(urlTablePage0, totalPages - 1);
    results = (
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-64">
            <div className="relative flex-1 min-w-48 max-w-sm">
              <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text" aria-hidden="true" />
              <input id="adm-members-coupons-overview-section-search" name="adm-members-coupons-overview-section-search"
                maxLength={100}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setUrlTablePage0(0);
                }}
                placeholder="Search coupons by code, branch, status..."
                aria-label="Search coupons"
                className="min-h-11 w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <select id="adm-members-coupons-overview-section-status-filter" name="adm-members-coupons-overview-section-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(parseStatusFilter(e.target.value));
                setUrlTablePage0(0);
              }}
              aria-label="Filter coupons by status"
              className="min-h-11 px-3 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Expired">Expired</option>
              <option value="Exhausted">Exhausted</option>
              <option value="Disabled">Disabled</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setIsFlyerModalOpen(true)} disabled={filteredCoupons.length === 0} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-purple-bg px-3 py-1.5 text-xs font-semibold text-purple-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer" title="Generate & Print Coupon Flyers">
              <Tag size={14} aria-hidden="true" />
              <span>Coupon Flyers</span>
            </button>
            <button type="button" onClick={() => exportCouponsCsv(filteredCoupons, locale)} disabled={filteredCoupons.length === 0} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-info bg-info-bg px-3 py-1.5 text-xs font-medium text-info-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer" title="Export Coupons to CSV">
              <Download size={14} strokeWidth={2} aria-hidden="true" />
              <span>CSV</span>
            </button>
            <button type="button" onClick={() => exportCouponsExcel(filteredCoupons, locale)} disabled={filteredCoupons.length === 0} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-success bg-success-bg px-3 py-1.5 text-xs font-medium text-success-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer" title="Export Coupons to Excel (.xls)">
              <FileSpreadsheet size={14} strokeWidth={2} aria-hidden="true" />
              <span>Excel</span>
            </button>
            <button type="button" onClick={() => printCouponsRosterHtml(filteredCoupons, locale)} disabled={filteredCoupons.length === 0} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-medium text-primary-text hover:opacity-90 motion-safe:transition-opacity disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer" title="Print Coupons Roster">
              <Printer size={14} strokeWidth={2} aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>
        <div className="grid gap-3 md:hidden" aria-label={t('PAGE_TITLE')}>
          {filteredCoupons.slice(effectivePage * 25, (effectivePage + 1) * 25).map((coupon) => (
            <article key={`mobile-${coupon.id}`} className="rounded-xl border border-border bg-surface-highlight p-4 shadow-card space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono font-bold text-text-primary">{coupon.code}</div>
                  <div className="text-xs text-text-secondary">
                    {(() => {
                      const raw = (coupon.branchApplicability ?? '').trim();
                      if (!raw) return displayValue(raw);
                      return branchNameById.get(raw.toLowerCase()) ?? raw;
                    })()}
                  </div>
                </div>
                <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-text-primary">
                  {coupon.status === 'Active' ? t('STATUS_ACTIVE') : coupon.status === 'Expired' ? t('STATUS_EXPIRED') : coupon.status === 'Disabled' ? t('STATUS_DISABLED') : coupon.status === 'Exhausted' ? (typeof t.has === 'function' && t.has('STATUS_EXHAUSTED') ? t('STATUS_EXHAUSTED') : 'Exhausted') : displayValue(coupon.status)}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <dt className="text-text-secondary">{t('COLUMN_DISCOUNT')}</dt>
                  <dd className="font-bold text-text-primary">{formatAdminCouponsDiscount(coupon, locale, t('DISCOUNT_SUFFIX'))}</dd>
                </div>
                <div>
                  <dt className="text-text-secondary">{t('COLUMN_USAGE')}</dt>
                  <dd className="text-text-primary">{displayValue(coupon.usedCount)}/{displayValue(coupon.maxUses)}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-text-secondary">{t('COLUMN_EXPIRY')}</dt>
                  <dd className="text-text-primary">{formatAdminCouponsDate(coupon.expiry, locale)}</dd>
                </div>
              </dl>
              {(onEditCoupon || onToggleCoupon || onDeleteCoupon) && (
                <div className="flex items-center justify-end gap-1.5 border-t border-border pt-2">
                  {onEditCoupon && (
                    <button type="button" disabled={isMutating} onClick={() => onEditCoupon(coupon)} aria-label={`Edit coupon ${coupon.code}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-text-secondary hover:text-primary-text disabled:opacity-50"><Pencil size={16} aria-hidden="true" /></button>
                  )}
                  {onToggleCoupon && (
                    <button type="button" disabled={isMutating || !(coupon.status === 'Active' || coupon.status === 'Disabled')} onClick={() => onToggleCoupon(coupon)} aria-label={coupon.status === 'Active' ? `Disable coupon ${coupon.code}` : `Activate coupon ${coupon.code}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-border bg-card text-text-secondary hover:text-primary-text disabled:opacity-50"><Power size={16} aria-hidden="true" /></button>
                  )}
                  {onDeleteCoupon && (
                    <button type="button" disabled={isMutating} onClick={() => onDeleteCoupon(coupon)} aria-label={t('DELETE_DEMO_COUPON_LABEL', { code: coupon.code })} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-danger bg-card text-danger-text hover:bg-danger-bg disabled:opacity-50"><Trash2 size={16} aria-hidden="true" /></button>
                  )}
                </div>
              )}
            </article>
          ))}
          {filteredCoupons.length === 0 && (
            <div className="rounded-xl border border-border bg-surface-highlight p-6 text-center text-xs text-text-secondary">
              {t('EMPTY_TITLE')}
            </div>
          )}
          {filteredCoupons.length > 25 ? (
            <div className="flex items-center justify-between gap-2 pt-2 text-xs text-text-secondary">
              <button
                type="button"
                disabled={effectivePage === 0}
                onClick={() => setUrlTablePage0(Math.max(0, effectivePage - 1))}
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-highlight px-3 font-semibold text-text-primary disabled:opacity-40"
              >
                Prev
              </button>
              <span>Page {effectivePage + 1} / {Math.ceil(filteredCoupons.length / 25)}</span>
              <button
                type="button"
                disabled={(effectivePage + 1) * 25 >= filteredCoupons.length}
                onClick={() => setUrlTablePage0(effectivePage + 1)}
                className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-highlight px-3 font-semibold text-text-primary disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
        <div className="hidden md:block overflow-hidden rounded-xl border border-border bg-surface-highlight">
      <DataGrid rowData={filteredCoupons} columnDefs={columns} pagination pageSize={25} emptyMessage={t('EMPTY_TITLE')} page={effectivePage} onPageChange={setUrlTablePage0} />
        </div>

        <AdminMembersCouponsFlyerModal isOpen={isFlyerModalOpen} onClose={() => setIsFlyerModalOpen(false)} coupons={filteredCoupons} />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 text-text-primary">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 md:p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">{t('PAGE_TITLE')}</h1>
            <p className="text-xs sm:text-sm text-text-secondary">{t('PAGE_SUBTITLE')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              title={t('CREATE_COUPON')}
              onClick={onCreateCoupon}
            >
              <Plus size={16} strokeWidth={2} aria-hidden="true" />
              <span>{t('CREATE_COUPON')}</span>
            </button>
          </div>
        </div>
      </div>

      <section aria-label={t('KPI_SECTION_LABEL')} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-[1.01]"
          >
            <svg aria-hidden="true" className="absolute bottom-0 end-0 w-36 h-20 opacity-20 group-hover:opacity-35 pointer-events-none" viewBox="0 0 150 45">
              <path d="M0,32 Q25,18 55,24 T95,14 T130,20 T150,8" fill="none" stroke={metric.strokeColor} strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div className="relative z-10 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-text-secondary truncate">{metric.label}</p>
                <p className="mt-3 sm:mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-text-primary tabular-nums" aria-live={isPending ? 'off' : 'polite'}>
                  {isPending ? t('KPI_LOADING') : isError ? '—' : metric.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110 shadow-card ${metric.iconBox}`}>
                <Tag size={18} strokeWidth={2.2} aria-hidden="true" />
              </div>
            </div>
            <div className="relative z-10 mt-3.5 pt-2.5 border-t border-border flex items-center gap-1.5">
              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold shadow-card ${metric.badgeBg}`}>
                {metric.trend}
              </span>
            </div>
          </div>
        ))}
      </section>

      {results}
    </div>
  );
}

export type { AdminCouponsOverviewSectionProps };
