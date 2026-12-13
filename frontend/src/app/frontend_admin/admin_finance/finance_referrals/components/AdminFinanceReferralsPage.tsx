'use client';
// Responsibility: AdminFinanceReferralsPage component owned by admin_finance; responsibility folder: admin_finance_components_views.

import { AdminFinanceReferralPayoutVoucherModal } from '@/app/frontend_admin/admin_finance/finance_referrals/components/AdminFinanceReferralPayoutVoucherModal';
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
import { useAdminFinanceReferralsData } from '@/app/frontend_admin/admin_finance/finance_referrals/hooks/useAdminFinanceReferralsData';
import type { AdminFinanceDemoReferrer } from '@/app/frontend_admin/admin_finance/finance_referrals/types/AdminFinanceReferralsTypes';
import {
  exportReferralsCsv,
  exportReferralsExcel,
} from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsCsvExcel';
import { printReferralsLeaderboard } from '@/app/frontend_admin/admin_finance/finance_referrals/utils/adminFinanceReferralsPrintHtml';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { AlertCircle, Download, FileSpreadsheet, Printer, RefreshCw, RotateCcw, Search, Users2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';

function isValidHorizon(val: string | null): val is AdminFinanceReferralsTimeHorizon {
  return val === 'all' || val === 'today' || val === 'this_week' || val === 'this_month' || val === 'custom';
}

export function AdminFinanceReferralsPage() {
  const t = useTranslations('ADMIN_FINANCE_REFERRALS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();

  const {
    referrers,
    isLoading,
    isError,
    refetch,
    activeVoucher,
    setActiveVoucher,
    handleConfirmRedeem,
    handleViewVoucher,
  } = useAdminFinanceReferralsData(selectedBranchId, selectedBranch?.name);

  const [redeemTarget, setRedeemTarget] = useState<AdminFinanceDemoReferrer | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [search, setSearch] = useState(() => searchParams?.get('q') ?? '');
  const [sortField, setSortField] = useState<ReferralsSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(() => {
    const raw = Number(searchParams?.get('page') ?? '0');
    return Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) : 0;
  });
  const [pageSize, setPageSize] = useState(10);

  const initialHorizon = searchParams?.get('range') ?? null;
  const [timeRange, setTimeRangeState] = useState<AdminFinanceReferralsTimeHorizon>(
    isValidHorizon(initialHorizon) ? initialHorizon : 'this_month',
  );
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const syncUrlParams = useCallback(
    (next: { q?: string; range?: AdminFinanceReferralsTimeHorizon; page?: number }) => {
      if (!pathname || !router?.replace) return;
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      const qVal = next.q !== undefined ? next.q : search;
      const rVal = next.range !== undefined ? next.range : timeRange;
      const pVal = next.page !== undefined ? next.page : page;

      if (qVal.trim()) params.set('q', qVal);
      else params.delete('q');
      if (rVal !== 'this_month') params.set('range', rVal);
      else params.delete('range');
      if (pVal > 0) params.set('page', String(pVal));
      else params.delete('page');

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, search, timeRange, page],
  );

  const setTimeRange = useCallback(
    (nextRange: AdminFinanceReferralsTimeHorizon) => {
      setTimeRangeState(nextRange);
      setPage(0);
      syncUrlParams({ range: nextRange, page: 0 });
    },
    [syncUrlParams],
  );

  const timeRangeLabel = timeRange === 'all' ? 'All Time' : timeRange === 'today' ? 'Today' : timeRange === 'this_week' ? 'This Week' : timeRange === 'this_month' ? 'This Month' : 'Custom Range';

  const toggleSort = (field: ReferralsSortField) => {
    setPage(0);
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
      const matchBranch = isAllBranches || !selectedBranch || !r.branch || r.branch.toLowerCase().includes(selectedBranch.name.toLowerCase());
      const matchSearch = !q || r.name.toLowerCase().includes(q) || r.smartId?.toLowerCase().includes(q) || r.referredNames.some((rn) => rn.toLowerCase().includes(q));
      return matchBranch && matchSearch;
    });
  }, [search, isAllBranches, selectedBranch, referrers]);

  const horizonMultiplier = timeRange === 'today' ? 0.12 : timeRange === 'this_week' ? 0.35 : timeRange === 'this_month' ? 0.85 : timeRange === 'custom' ? 0.6 : 1.0;

  const totalReferrals = useMemo(
    () => Math.max(1, Math.round(filteredReferrers.reduce((a, referrer) => a + referrer.referredNames.length, 0) * horizonMultiplier)),
    [filteredReferrers, horizonMultiplier],
  );
  const totalBonus = useMemo(
    () => Math.round(filteredReferrers.reduce((a, r) => a + r.bonusEarned, 0) * horizonMultiplier),
    [filteredReferrers, horizonMultiplier],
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

  const paginatedReferrers = useMemo(() => sortedReferrers.slice(page * pageSize, (page + 1) * pageSize), [sortedReferrers, page, pageSize]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border-focus bg-primary-subtle px-2.5 py-0.5 text-xs font-semibold text-primary">
            <Users2 size={13} aria-hidden="true" />
            Student Referral Rewards
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">{t('TITLE')}</h1>
        <p className="text-xs sm:text-sm text-text-secondary max-w-2xl leading-relaxed">{t('SUBTITLE')}</p>
      </div>

      {isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{t('LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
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
        setCustomStartDate={setCustomStartDate}
        customEndDate={customEndDate}
        setCustomEndDate={setCustomEndDate}
        timeRangeLabel={timeRangeLabel}
        activeCount={filteredReferrers.length}
      />

      <AdminFinanceReferralsKpiCards
        totalReferrals={totalReferrals}
        totalBonus={totalBonus}
        topReferrer={topReferrer}
        timeRangeLabel={timeRangeLabel}
        activeCount={filteredReferrers.length}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              maxLength={100}
              type="text"
              placeholder="Search referrer or student name..."
              value={search}
              onChange={(e) => {
                const nextQ = e.target.value;
                setSearch(nextQ);
                setPage(0);
                syncUrlParams({ q: nextQ, page: 0 });
              }}
              className="min-h-11 w-full rounded-md border border-border bg-input pl-9 pr-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          {(search.trim() !== '' || timeRange !== 'this_month' || sortField !== null) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTimeRange('this_month');
                setSortField(null);
                setPage(0);
                syncUrlParams({ q: '', range: 'this_month', page: 0 });
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover self-start sm:self-auto cursor-pointer"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => exportReferralsCsv(filteredReferrers, selectedBranch?.name ?? t('ALL_BRANCHES'))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-card cursor-pointer"
            title="Export leaderboard to CSV"
          >
            <Download size={14} className="text-primary" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportReferralsExcel(filteredReferrers, selectedBranch?.name ?? t('ALL_BRANCHES'))}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-card cursor-pointer"
            title="Export leaderboard to Excel (.xls)"
          >
            <FileSpreadsheet size={14} className="text-success-text" aria-hidden="true" />
            <span>Excel (.xls)</span>
          </button>
          <button
            type="button"
            onClick={() => printReferralsLeaderboard(filteredReferrers, selectedBranch ? selectedBranch.name : t('ALL_BRANCHES'), timeRangeLabel)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shadow-card cursor-pointer"
            title="Print referral leaderboard summary"
          >
            <Printer size={14} className="text-info-text" aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>
      </div>

      <AdminFinanceReferralsTable
        paginatedReferrers={paginatedReferrers}
        filteredCount={filteredReferrers.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(newSize: number) => { setPageSize(newSize); setPage(0); }}
        isLoading={isLoading}
        sortField={sortField}
        sortDirection={sortDirection}
        onToggleSort={toggleSort}
        expandedId={expanded}
        onToggleExpand={setExpanded}
        onRedeem={(ref) => setRedeemTarget(ref)}
        onViewVoucher={handleViewVoucher}
      />

      <AdminFinanceReferralsRedeemModal referrer={redeemTarget} isOpen={Boolean(redeemTarget)} onClose={() => setRedeemTarget(null)} onConfirmRedeem={handleConfirmRedeem} />
      <AdminFinanceReferralPayoutVoucherModal voucher={activeVoucher} isOpen={Boolean(activeVoucher)} onClose={() => setActiveVoucher(null)} />
    </div>
  );
}

export default AdminFinanceReferralsPage;
