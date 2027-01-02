'use client';

import { ManagerFinanceTrustScoresLoadingState } from '@/app/frontend_manager/manager_finance/finance_trust_scores/components/ManagerFinanceTrustScoresLoadingState';
import ManagerFinanceTrustScoresKpiGrid from '@/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresKpiGrid';
import { isUnratedTrustScoreStudent, ManagerFinanceTrustScoresTable, type TrustSortField } from '@/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTable';
import { useManagerFinanceTrustScoresData } from '@/app/frontend_manager/manager_finance/finance_trust_scores/hooks/useManagerFinanceTrustScoresData';
import { useManagerTrustScoresUrlFilters } from '@/app/frontend_manager/manager_finance/finance_trust_scores/hooks/useManagerFinanceTrustScoresUrlFilters';
import type { ManagerFinanceTrustScoresRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_trust_scores/types/ManagerFinanceTrustScoresComponentTypes';
import { MANAGER_FINANCE_TRUST_SCORES_API } from '@/app/frontend_manager/manager_finance/finance_trust_scores/config/manager_finance_trust_scores.url_config';
import { useScopedShiftNames } from '@/lib/useScopedShiftNames';
import { MultiSelectDropdown, splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { Download, Printer, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

// RESPONSIBILITY: Entry page for the manager_trust_scores module.
// DATA FLOW: Next.js Router -> Page -> Components

const URL_FILTERS = {
  level: { defaultValue: 'all', allowedValues: ['all', 'reliable', 'moderate', 'low', 'unrated'] },
  shift: { defaultValue: 'all' },
} as const;

export default function ManagerFinanceTrustScoresTrustScorePage(_routeQuery: ManagerFinanceTrustScoresRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_trust_scores.ui');
  const tErrors = useTranslations('manager.manager_trust_scores.errors');
  const { students, exportTrustScoresCsvReport, isLoading, isError, error, refetch } = useManagerFinanceTrustScoresData();
  const { values: urlFilters, setValue: setUrlFilter } = useManagerTrustScoresUrlFilters(URL_FILTERS);
  const searchInputId = useId();
  const levelFilterId = useId();
  const shiftFilterId = useId();
  const levelFilter = urlFilters.level;
  const shiftFilter = urlFilters.shift;
  const selectedShifts = useMemo(
    () => (shiftFilter === 'all' ? [] : splitIndividualFilterTokens([shiftFilter])),
    [shiftFilter],
  );
  const shiftLabels: Record<string, string> = {
    Morning: tManagerUi('shift_morning'),
    Afternoon: tManagerUi('shift_afternoon'),
    Evening: tManagerUi('shift_evening'),
    Night: tManagerUi('shift_night'),
    'Full Day': tManagerUi('shift_full_day'),
  };

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<TrustSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (field: TrustSortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else {
        setSortField(null);
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const apiShiftNames = useScopedShiftNames(MANAGER_FINANCE_TRUST_SCORES_API.SHIFTS, 'manager_trust_scores', 'manager');
  const shiftOptions = useMemo(
    () => splitIndividualFilterTokens([...apiShiftNames, ...students.map((s) => s.shift)]).sort((a, b) => a.localeCompare(b)),
    [apiShiftNames, students],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const wantedShifts = new Set(selectedShifts.map((tok) => tok.toLowerCase()));
    return students.filter((s) => {
      const unrated = isUnratedTrustScoreStudent(s);
      const lm =
        levelFilter === 'all' ||
        (levelFilter === 'unrated' ? unrated : !unrated && s.badge.toLowerCase() === levelFilter);
      const rowShiftTokens = splitIndividualFilterTokens([s.shift]).map((tok) => tok.toLowerCase());
      const sm = wantedShifts.size === 0 || rowShiftTokens.some((tok) => wantedShifts.has(tok));
      const qm = !q || s.studentName.toLowerCase().includes(q) || s.smartId.toLowerCase().includes(q);
      return lm && sm && qm;
    });
  }, [levelFilter, students, searchQuery, selectedShifts]);

  const sortedRows = useMemo(() => {
    if (!sortField) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = typeof aVal === 'number' && typeof bVal === 'number'
        ? aVal - bVal
        : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDirection]);

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

  // Align KPI low-trust count with authoritative BE badge enum & exclude unrated zero-history members from average.
  const ratedStudents = students.filter((s) => !isUnratedTrustScoreStudent(s));
  const lowTrust = ratedStudents.filter((s) => s.badge.trim().toLowerCase() === 'low').length;
  const avg = ratedStudents.length > 0
    ? Math.round(ratedStudents.reduce((a, s) => a + s.trustScore, 0) / ratedStudents.length)
    : 0;

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

  const handleExportCsv = () => {
    void exportTrustScoresCsvReport({
      badge: levelFilter !== 'all' && levelFilter !== 'unrated' ? levelFilter.toUpperCase() : undefined,
      shift: selectedShifts.length > 0 ? selectedShifts.join(',') : undefined,
      search: searchQuery.trim() || undefined,
    }).then((ok) => {
      if (ok) toast.success(tManagerUi('exported_csv_notice'));
    });
  };

  if (isLoading && students.length === 0) {
    return <ManagerFinanceTrustScoresLoadingState />;
  }

  return (
    <div
      className="space-y-6"
      data-testid="manager-finance-trust-scores-page"
      data-route-view={_routeQuery.view}
      data-route-id={_routeQuery.id}
    >
      {isError && (
        <div role="alert" className="fin-card p-3 border border-danger bg-danger-bg text-danger-text flex items-center justify-between gap-3 text-xs">
          <span>{error || tErrors('LOAD_FAILED')}</span>
          <button type="button" onClick={() => void refetch()} className="mgr-btn-ghost mgr-btn-sm min-h-11">
            {tErrors('RETRY')}
          </button>
        </div>
      )}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <h1 className="fin-page-title">{tManagerUi('trust_scores')}</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
              <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
              {tManagerUi('active_reliability_desk')}
            </span>
          </div>
          <p className="fin-page-subtitle">{tManagerUi('student_reliability_rankings_based_on_payment_promise_hi_3c43fe')}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap print:hidden">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover text-text-primary border border-border shadow-sm cursor-pointer motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            title={tManagerUi('export_csv_title')}
          >
            <Download size={13} className="text-text-secondary" aria-hidden="true" />
            <span>{tManagerUi('export_csv_label')}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover text-text-primary border border-border shadow-sm cursor-pointer motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            title={tManagerUi('print_pdf_title')}
          >
            <Printer size={13} className="text-text-secondary" aria-hidden="true" />
            <span>{tManagerUi('print_pdf_label')}</span>
          </button>
        </div>
      </div>

      <ManagerFinanceTrustScoresKpiGrid
        scoredCount={ratedStudents.length}
        lowTrustCount={lowTrust}
        avgTrustScore={avg}
        hasError={isError}
        scoredLabel={tManagerUi('scored_students')}
        lowTrustLabel={tManagerUi('low_trust_less_than_40')}
        avgLabel={tManagerUi('average_trust_score')}
      />

      <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-surface border border-border print:hidden">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          <input
            maxLength={100}
            id={searchInputId}
            name="searchQuery"
            type="search"
            placeholder={tManagerUi('search_by_name_or_smart_id')}
            aria-label={tManagerUi('search_by_name_or_smart_id')}
            className="mgr-input !pl-10 !pr-11 text-xs w-full focus-visible:ring-2 focus-visible:ring-focus-ring outline-none"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPage(0);
              }}
              className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-full hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-focus-ring outline-none motion-safe:transition-colors"
              title={tManagerUi('clear_search_label')}
              aria-label={tManagerUi('clear_search_label')}
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>
        <select
          id={levelFilterId}
          name="levelFilter"
          className="min-h-11 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer w-full sm:w-auto min-w-[130px] outline-none"
          value={levelFilter}
          onChange={(e) => {
            setUrlFilter('level', e.target.value);
            setPage(0);
          }}
          aria-label={tManagerUi('all_levels')}
        >
          <option value="all">{tManagerUi('all_levels')}</option>
          <option value="reliable">{tManagerUi('reliable')}</option>
          <option value="moderate">{tManagerUi('moderate_ea8b09')}</option>
          <option value="low">{tManagerUi('low_trust_056d0a')}</option>
          <option value="unrated">{tManagerUi('unrated_badge')}</option>
        </select>
        <MultiSelectDropdown
          id={shiftFilterId}
          aria-label={tManagerUi('all_shifts')}
          placeholder={tManagerUi('all_shifts')}
          data-testid="trust-scores-shift-multiselect"
          options={shiftOptions.map((shift) => ({ value: shift, label: shiftLabels[shift] ?? shift }))}
          values={selectedShifts}
          selectedCountLabel={(n) => tManagerUi('shifts_selected_count', { count: n })}
          selectAllLabel={tManagerUi('select_all_label')}
          clearLabel={tManagerUi('clear_label')}
          emptyMessage={tManagerUi('no_shifts_available')}
          onChange={(vals) => {
            setUrlFilter('shift', vals.length === 0 ? 'all' : vals.join(','));
            setPage(0);
          }}
        />
        {(levelFilter !== 'all' || shiftFilter !== 'all' || searchQuery.trim() !== '') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setUrlFilter('level', 'all');
              setUrlFilter('shift', 'all');
              setPage(0);
            }}
            className="w-full sm:w-auto justify-center inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm outline-none motion-safe:transition-colors"
          >
            <X size={13} aria-hidden="true" /> {tManagerUi('reset_filters_label')}
          </button>
        )}
        <span role="status" aria-live="polite" className="ml-auto text-xs text-text-secondary whitespace-nowrap">
          {tManagerUi('trust_scores_loaded_status', { count: filtered.length })}
        </span>
      </div>

      <ManagerFinanceTrustScoresTable
        paginated={paginated}
        totalRows={totalRows}
        filteredCount={filtered.length}
        searchQuery={searchQuery}
        shiftLabels={shiftLabels}
        sortField={sortField}
        sortDirection={sortDirection}
        onToggleSort={toggleSort}
        page={effectivePage}
        pageSize={pageSize}
        pageCount={pageCount}
        onPageChange={setPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setPage(0);
        }}
      />
    </div>
  );
}
