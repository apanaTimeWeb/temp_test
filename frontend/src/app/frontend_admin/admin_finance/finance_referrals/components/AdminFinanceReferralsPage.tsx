'use client';
// Responsibility: AdminFinanceReferralsPage component owned by admin_finance; responsibility folder: admin_finance_components_views.

import { AdminFinanceReferralPayoutVoucherModal } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralPayoutVoucherModal';
import { AdminFinanceReferralsCreateButton } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsCreateButton';
import { AdminFinanceReferralsDeleteModal } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsDeleteModal';
import { AdminFinanceReferralsKpiCards } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsKpiCards';
import { AdminFinanceReferralsRedeemModal } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsRedeemModal';
import {
  AdminFinanceReferralsTable,
  type ReferralsSortField,
} from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsTable';
import {
  AdminFinanceReferralsTimeHorizonBar,
  type AdminFinanceReferralsTimeHorizon,
} from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsTimeHorizonBar';
import { AdminFinanceReferralsToolbar } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralsToolbar';
import { useAdminFinanceReferralsData } from '@/app/frontend_admin/admin_finance/finance_referrals/hooks/useAdminFinanceReferralsData';
import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import {
  exportReferralsCsv,
  exportReferralsExcel,
} from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsCsvExcel';
import {
  isValidReferralHorizon,
  resolveReferralDateWindow,
} from '@/app/frontend_admin/admin_finance/finance_referrals/utils/AdminFinanceReferralsFormat';
import { printReferralsLeaderboard } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsPrintHtml';
import { resolveAdminFinanceReferralsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/resolveAdminFinanceReferralsErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AlertCircle, RefreshCw, Users2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export function AdminFinanceReferralsPage() {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  const [redeemTarget, setRedeemTarget] = useState<AdminFinanceDemoReferrer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminFinanceDemoReferrer | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [search, setSearch] = useState(() => searchParams?.get('q') ?? '');
  const [sortField, setSortField] = useState<ReferralsSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(() => {
    const raw = Number(searchParams?.get('page') ?? '0');
    return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
  });
  const [pageSize, setPageSize] = useState(10);

  const prevBranchRef = useRef<string | undefined>(selectedBranchId);
  useEffect(() => {
    if (prevBranchRef.current !== selectedBranchId) {
      prevBranchRef.current = selectedBranchId;
      setPage(0);
    }
  }, [selectedBranchId]);

  const initialHorizon = searchParams?.get('range') ?? null;
  const [timeRange, setTimeRangeState] = useState<AdminFinanceReferralsTimeHorizon>(
    isValidReferralHorizon(initialHorizon) ? initialHorizon : 'all',
  );
  const [customStartDate, setCustomStartDate] = useState(() => searchParams?.get('from') ?? '');
  const [customEndDate, setCustomEndDate] = useState(() => searchParams?.get('to') ?? '');
  const isCustomRangeInvalid = timeRange === 'custom' && Boolean(customStartDate && customEndDate && customStartDate > customEndDate);
  const dateWindow = useMemo(
    () => (isCustomRangeInvalid ? {} : resolveReferralDateWindow(timeRange, customStartDate, customEndDate)),
    [timeRange, customStartDate, customEndDate, isCustomRangeInvalid],
  );

  const {
    referrers, isLoading, isError, error, isDeleting, refetch,
    activeVoucher, setActiveVoucher, handleConfirmRedeem, handleDeleteReferral, handleViewVoucher,
  } = useAdminFinanceReferralsData(selectedBranchId, selectedBranch?.name, dateWindow);

  const syncUrlParams = useCallback(
    (next: { q?: string; range?: AdminFinanceReferralsTimeHorizon; page?: number; from?: string; to?: string }) => {
      if (!pathname || !router?.replace) return;
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      const qVal = next.q !== undefined ? next.q : search;
      const rVal = next.range !== undefined ? next.range : timeRange;
      const pVal = next.page !== undefined ? next.page : page;
      const fVal = next.from !== undefined ? next.from : customStartDate;
      const tVal = next.to !== undefined ? next.to : customEndDate;

      if (qVal.trim()) params.set('q', qVal);
      else params.delete('q');
      if (rVal !== 'all') params.set('range', rVal);
      else params.delete('range');
      if (rVal === 'custom' && fVal) params.set('from', fVal);
      else params.delete('from');
      if (rVal === 'custom' && tVal) params.set('to', tVal);
      else params.delete('to');
      if (pVal > 0) params.set('page', String(pVal));
      else params.delete('page');

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, search, timeRange, page, customStartDate, customEndDate],
  );

  const setTimeRange = useCallback(
    (nextRange: AdminFinanceReferralsTimeHorizon) => {
      setTimeRangeState(nextRange);
      setPage(0);
      syncUrlParams({ range: nextRange, page: 0 });
    },
    [syncUrlParams],
  );

  const timeRangeLabel =
    timeRange === 'all'
      ? t('RANGE_ALL_TIME')
      : timeRange === 'today'
        ? t('RANGE_TODAY')
        : timeRange === 'this_week'
          ? t('RANGE_THIS_WEEK')
          : timeRange === 'this_month'
            ? t('RANGE_THIS_MONTH')
            : t('RANGE_CUSTOM');

  const toggleSort = (field: ReferralsSortField) => {
    setPage(0);
    syncUrlParams({ page: 0 });
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const filteredReferrers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return referrers.filter((r) => {
      const selectedName = (selectedBranch?.name ?? '').toLowerCase().trim();
      const matchBranch =
        isAllBranches ||
        selectedBranchId.toUpperCase() === 'ALL' ||
        !selectedBranch ||
        (r.branchId && selectedBranch.id
          ? r.branchId.toLowerCase() === selectedBranch.id.toLowerCase()
          : Boolean(selectedName) && (r.branch ?? '').trim().toLowerCase() === selectedName);
      const matchSearch = !q || r.name.toLowerCase().includes(q) || r.smartId?.toLowerCase().includes(q) || r.referredNames.some((rn) => rn.toLowerCase().includes(q));
      return matchBranch && matchSearch;
    });
  }, [search, isAllBranches, selectedBranchId, selectedBranch, referrers]);

  const totalReferrals = useMemo(
    () => filteredReferrers.reduce((a, referrer) => a + referrer.referredNames.length, 0),
    [filteredReferrers],
  );
  const activeCurrency = filteredReferrers[0]?.currency ?? 'INR';
  const totalBonus = useMemo(
    () => filteredReferrers.filter((r) => (r.currency ?? activeCurrency) === activeCurrency).reduce((a, r) => a + r.bonusEarned, 0),
    [filteredReferrers, activeCurrency],
  );
  const topReferrer = useMemo(
    () => [...filteredReferrers].sort((left, right) => right.referredNames.length - left.referredNames.length)[0] ?? { name: '—', referredNames: [] as string[] },
    [filteredReferrers],
  );

  const sortedReferrers = useMemo(() => {
    if (!sortField) return filteredReferrers;
    return [...filteredReferrers].sort((a, b) => {
      if (sortField === 'name') {
        return sortDirection === 'asc'
          ? a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
          : b.name.localeCompare(a.name, undefined, { numeric: true, sensitivity: 'base' });
      }
      const val = (item: AdminFinanceDemoReferrer) =>
        sortField === 'referredCount' ? item.referredNames.length : sortField === 'bonusEarned' ? item.bonusEarned : sortField === 'redeemed' ? item.redeemed : item.bonusEarned - item.redeemed;
      return sortDirection === 'asc' ? val(a) - val(b) : val(b) - val(a);
    });
  }, [filteredReferrers, sortField, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(sortedReferrers.length / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginatedReferrers = useMemo(
    () => sortedReferrers.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize),
    [sortedReferrers, effectivePage, pageSize],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="space-y-1">
        <div className="flex items-center gap-2"><span className="inline-flex items-center gap-1.5 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary-text"><Users2 size={13} aria-hidden="true" />{t('BADGE_LABEL')}</span></div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">{t('TITLE')}</h1>
        <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('SUBTITLE')}</p>
      </div><AdminFinanceReferralsCreateButton onSuccess={() => void refetch()} /></div>

      {isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              {resolveAdminFinanceReferralsErrorMessage(error, {
                network: t('ERROR_NETWORK'),
                timeout: t('ERROR_TIMEOUT'),
                generic: t('LOAD_FAILED'),
              })}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{t('RETRY_BUTTON')}</span>
          </button>
        </div>
      ) : null}

      <AdminFinanceReferralsTimeHorizonBar
        timeRange={timeRange}
        setTimeRange={setTimeRange}
        customStartDate={customStartDate}
        setCustomStartDate={(val) => { setCustomStartDate(val); setPage(0); syncUrlParams({ range: 'custom', from: val, page: 0 }); }}
        customEndDate={customEndDate}
        setCustomEndDate={(val) => { setCustomEndDate(val); setPage(0); syncUrlParams({ range: 'custom', to: val, page: 0 }); }}
        timeRangeLabel={timeRangeLabel}
        activeCount={filteredReferrers.length}
      />
      {isCustomRangeInvalid ? (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-4 py-2 text-xs font-semibold text-danger-text">
          Start date must be on or before end date.
        </div>
      ) : null}

      <AdminFinanceReferralsKpiCards
        totalReferrals={totalReferrals}
        totalBonus={totalBonus}
        topReferrer={topReferrer}
        timeRangeLabel={timeRangeLabel}
        activeCount={filteredReferrers.length}
        currencyCode={filteredReferrers[0]?.currency ?? 'INR'}
      />

      <AdminFinanceReferralsToolbar
        search={search}
        hasActiveFilters={search.trim() !== '' || timeRange !== 'all' || sortField !== null}
        onSearchChange={(nextQ) => {
          setSearch(nextQ);
          setPage(0);
          syncUrlParams({ q: nextQ, page: 0 });
        }}
        onReset={() => {
          setSearch('');
          setTimeRange('all');
          setCustomStartDate('');
          setCustomEndDate('');
          setSortField(null);
          setPage(0);
          syncUrlParams({ q: '', range: 'all', from: '', to: '', page: 0 });
        }}
        onExportCsv={() => exportReferralsCsv(filteredReferrers, selectedBranch?.name ?? t('ALL_BRANCHES'))}
        onExportExcel={() => exportReferralsExcel(filteredReferrers, selectedBranch?.name ?? t('ALL_BRANCHES'))}
        onPrint={() => printReferralsLeaderboard(filteredReferrers, selectedBranch ? selectedBranch.name : t('ALL_BRANCHES'), timeRangeLabel)}
      />

      <AdminFinanceReferralsTable
        paginatedReferrers={paginatedReferrers}
        filteredCount={filteredReferrers.length}
        page={effectivePage}
        pageSize={pageSize}
        onPageChange={(nextPage: number) => { setPage(nextPage); syncUrlParams({ page: nextPage }); }}
        onPageSizeChange={(newSize: number) => { setPageSize(newSize); setPage(0); syncUrlParams({ page: 0 }); }}
        isLoading={isLoading}
        sortField={sortField}
        sortDirection={sortDirection}
        onToggleSort={toggleSort}
        expandedId={expanded}
        onToggleExpand={setExpanded}
        onRedeem={(ref) => setRedeemTarget(ref)}
        onViewVoucher={handleViewVoucher}
        onDelete={(ref) => setDeleteTarget(ref)}
        isDeleting={isDeleting}
      />

      <AdminFinanceReferralsRedeemModal referrer={redeemTarget} isOpen={Boolean(redeemTarget)} onClose={() => setRedeemTarget(null)} onConfirmRedeem={handleConfirmRedeem} />
      <AdminFinanceReferralsDeleteModal referrer={deleteTarget} isDeleting={isDeleting} onCancel={() => setDeleteTarget(null)} onConfirm={handleDeleteReferral} />
      <AdminFinanceReferralPayoutVoucherModal voucher={activeVoucher} isOpen={Boolean(activeVoucher)} onClose={() => setActiveVoucher(null)} />
    </div>
  );
}

export default AdminFinanceReferralsPage;
