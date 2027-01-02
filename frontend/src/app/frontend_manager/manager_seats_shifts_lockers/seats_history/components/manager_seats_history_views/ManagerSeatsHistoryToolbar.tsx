'use client';

import { Calendar, ChevronDown, Download, History, RotateCcw, Search, ShieldAlert, SlidersHorizontal, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { MultiSelectDropdown } from '@/components/ui/select/MultiSelectDropdown';
import { formatHistoryIstIsoDate } from '@/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryFormatting';

export interface ManagerSeatsHistoryToolbarProps {
  filteredCount: number;
  timeHorizon: 'all' | '7days' | '30days' | '90days';
  setTimeHorizon: (value: 'all' | '7days' | '30days' | '90days') => void;
  searchScope: 'all' | 'studentName' | 'seatNo' | 'smartId';
  setSearchScope: (value: 'all' | 'studentName' | 'seatNo' | 'smartId') => void;
  search: string; setSearch: (value: string) => void;
  seatFilter: string; setSeatFilter: (value: string) => void;
  seatOptions: string[]; shiftOptions?: string[]; reasonOptions?: string[];
  shiftFilters: string[]; setShiftFilters: (value: string[]) => void;
  reasonFilter: string; setReasonFilter: (value: string) => void;
  dateFrom: string; setDateFrom: (value: string) => void;
  dateTo: string; setDateTo: (value: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void; onExportCsv: () => void; onOpenAuditModal: () => void;
}

/** Unified primary toolbar + collapsible More Filters row preserving all 9 Seat History controls. */
export function ManagerSeatsHistoryToolbar({
  filteredCount, timeHorizon, setTimeHorizon, searchScope, setSearchScope, search, setSearch,
  seatFilter, setSeatFilter, seatOptions, shiftOptions = [], reasonOptions = ['Admission', 'Shift Change', 'Seat Change'],
  shiftFilters, setShiftFilters, reasonFilter, setReasonFilter, dateFrom, setDateFrom, dateTo, setDateTo,
  hasActiveFilters, onResetFilters, onExportCsv, onOpenAuditModal,
}: ManagerSeatsHistoryToolbarProps) {
  const tManagerUi = useTranslations('manager.manager_seat_history.ui');
  const todayIst = formatHistoryIstIsoDate();
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const secondaryFilterCount =
    (seatFilter !== 'all' ? 1 : 0) +
    (shiftFilters.length > 0 ? 1 : 0) +
    (reasonFilter !== 'all' ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);

  return (
    <div className="flex flex-col gap-3 p-4 rounded-2xl bg-card border border-border shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
            <History size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-text-primary">{tManagerUi('seat_history')}</h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface text-text-primary border border-border">
                {filteredCount === 1 ? tManagerUi('toolbar_record_one', { count: filteredCount }) : tManagerUi('toolbar_record_many', { count: filteredCount })}
              </span>
              {timeHorizon === '30days' && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-warning-bg text-warning-text border border-warning">
                  {tManagerUi('toolbar_past_month_active')}
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              {tManagerUi('complete_occupancy_history_for_every_seat')}
            </p>
          </div>
        </div>
      </div>

      {/* Primary Row: Search Scope + Search + Time Horizon + Filter Toggle + Audit Seat Incident + Export CSV */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 min-w-0">
          <select
            id="seatshistorytoolbar_searchscope_1"
            name="searchScope"
            aria-label={tManagerUi('toolbar_search_scope_aria')}
            data-testid="manager-seats-search-scope"
            className="bg-surface text-text-primary text-xs font-semibold px-2.5 min-h-11 rounded-xl border border-border hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer shrink-0"
            value={searchScope}
            onChange={(e) => setSearchScope(e.target.value as 'all' | 'studentName' | 'seatNo' | 'smartId')}
          >
            <option value="all">{tManagerUi('toolbar_scope_all')}</option>
            <option value="studentName">{tManagerUi('toolbar_scope_student')}</option>
            <option value="seatNo">{tManagerUi('toolbar_scope_seat')}</option>
            <option value="smartId">{tManagerUi('toolbar_scope_smart_id')}</option>
          </select>

          <div className="relative flex-1 min-w-0">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              id="seat-history-search"
              name="search"
              maxLength={100}
              aria-label={tManagerUi('search_by_student_name_or_id')}
              data-testid="manager-seats-history-search-input"
              type="search"
              placeholder={
                searchScope === 'studentName'
                  ? tManagerUi('toolbar_placeholder_student')
                  : searchScope === 'seatNo'
                    ? tManagerUi('toolbar_placeholder_seat')
                    : searchScope === 'smartId'
                      ? tManagerUi('toolbar_placeholder_smart_id')
                      : tManagerUi('toolbar_placeholder_all')
              }
              className="mgr-input !pl-9 pr-10 text-xs w-full min-h-11 rounded-xl border border-border bg-surface text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={tManagerUi('toolbar_clear_search_aria')}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center p-1 text-danger-text hover:opacity-80 rounded-full motion-safe:transition-colors cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            id="seatshistorytoolbar_timehorizon_2"
            name="timeHorizon"
            aria-label={tManagerUi('toolbar_time_horizon_aria')}
            data-testid="manager-seats-time-horizon"
            className="bg-surface text-text-primary text-xs font-semibold px-2.5 min-h-11 rounded-xl border border-border hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
            value={timeHorizon}
            onChange={(e) => setTimeHorizon(e.target.value as 'all' | '7days' | '30days' | '90days')}
          >
            <option value="all">{tManagerUi('toolbar_horizon_all')}</option>
            <option value="30days">{tManagerUi('toolbar_horizon_30days')}</option>
            <option value="7days">{tManagerUi('toolbar_horizon_7days')}</option>
            <option value="90days">{tManagerUi('toolbar_horizon_90days')}</option>
          </select>

          <button
            type="button"
            data-testid="manager-seats-more-filters-toggle"
            aria-expanded={moreFiltersOpen}
            aria-controls="manager-seats-more-filters-panel"
            onClick={() => setMoreFiltersOpen((prev) => !prev)}
            className={`inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold px-3 rounded-xl border motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              moreFiltersOpen || secondaryFilterCount > 0
                ? 'border-primary bg-primary-subtle text-text-primary'
                : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            <span>{tManagerUi('toolbar_more_filters')}</span>
            {secondaryFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-primary text-on-primary text-xs font-bold">
                {secondaryFilterCount}
              </span>
            )}
            <ChevronDown size={13} className={`motion-safe:transition-transform ${moreFiltersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="manager-seat-history-audit-modal-btn"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold px-3 rounded-xl border border-warning bg-warning-bg hover:opacity-90 text-warning-text motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            onClick={onOpenAuditModal}
            title={tManagerUi('toolbar_audit_title')}
          >
            <ShieldAlert size={14} aria-hidden="true" />
            <span>{tManagerUi('toolbar_audit_btn')}</span>
          </button>

          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold px-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            onClick={onExportCsv}
          >
            <Download size={13} aria-hidden="true" />
            <span>{tManagerUi('toolbar_export_csv')}</span>
          </button>
        </div>
      </div>

      {/* Collapsible Secondary Row: Seat + Shift + Reason + Date From/To + Past 1 Month + Reset */}
      {moreFiltersOpen && (
        <div
          id="manager-seats-more-filters-panel"
          className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-border"
        >
          <button
            type="button"
            data-testid="manager-quick-past-1-month-btn"
            onClick={() => setTimeHorizon(timeHorizon === '30days' ? 'all' : '30days')}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 min-h-11 rounded-xl border motion-safe:transition-all cursor-pointer shrink-0 ${
              timeHorizon === '30days'
                ? 'bg-warning-bg text-warning-text border-warning shadow-sm ring-1 ring-warning'
                : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:border-warning'
            }`}
            title={tManagerUi('toolbar_past_month_title')}
          >
            <Calendar size={13} className={timeHorizon === '30days' ? 'text-warning-text' : 'text-text-secondary'} aria-hidden="true" />
            <span>{tManagerUi('toolbar_past_month_btn')}</span>
          </button>

          <div className="min-w-[140px] shrink-0">
            <SearchableCombobox
              aria-label={tManagerUi('filter_by_seat')}
              data-testid="manager-seats-history-seat-filter"
              options={[
                { value: 'all', label: tManagerUi('all_seats') },
                ...seatOptions.map((seatNo): ComboboxOption => ({ value: seatNo, label: seatNo })),
              ]}
              value={seatFilter}
              onChange={setSeatFilter}
              placeholder={tManagerUi('all_seats')}
              searchPlaceholder={tManagerUi('toolbar_search_seat_placeholder')}
              clearable={false}
              countLabel={tManagerUi('toolbar_count_label_seats')}
            />
          </div>

          <div className="min-w-[160px] shrink-0">
            <MultiSelectDropdown
              id="seatshistorytoolbar_shiftfilter_3"
              name="shiftFilter"
              aria-label={tManagerUi('toolbar_shift_filter_aria')}
              data-testid="seats-history-shift-multiselect"
              options={shiftOptions.map((sh) => ({ value: sh, label: sh }))}
              values={shiftFilters}
              onChange={setShiftFilters}
              placeholder={tManagerUi('toolbar_all_shifts')}
              selectedCountLabel={(count) => tManagerUi('n_shifts_selected', { count })}
              emptyMessage={tManagerUi('no_shifts_found')}
            />
          </div>

          <select
            id="seatshistorytoolbar_reasonfilter_4"
            name="reasonFilter"
            aria-label={tManagerUi('toolbar_reason_filter_aria')}
            className="bg-surface text-text-primary text-xs font-semibold px-2.5 min-h-11 rounded-xl border border-border hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer shrink-0"
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
          >
            <option value="all">{tManagerUi('toolbar_all_reasons')}</option>
            {reasonOptions.map((rs) => (<option key={rs} value={rs}>{rs}</option>))}
          </select>

          <div className="flex items-center gap-1.5 px-2.5 min-h-11 rounded-xl border border-border bg-surface text-xs shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tManagerUi('toolbar_from_label')}</span>
            <input id="seat-history-date-from" name="dateFrom" maxLength={100} aria-label={tManagerUi('date_from')} type="date" max={dateTo && dateTo < todayIst ? dateTo : todayIst} className="bg-transparent text-text-primary text-xs focus:outline-none cursor-pointer" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>

          <div className="flex items-center gap-1.5 px-2.5 min-h-11 rounded-xl border border-border bg-surface text-xs shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">{tManagerUi('toolbar_to_label')}</span>
            <input id="seat-history-date-to" name="dateTo" maxLength={100} aria-label={tManagerUi('date_to')} type="date" min={dateFrom || undefined} max={todayIst} className="bg-transparent text-text-primary text-xs focus:outline-none cursor-pointer" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>

          {hasActiveFilters && (
            <button type="button" onClick={onResetFilters} className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 min-h-11 rounded-xl border border-danger bg-danger-bg text-danger-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer shrink-0" title={tManagerUi('toolbar_reset_title')}>
              <RotateCcw size={13} className="shrink-0 text-danger-text" aria-hidden="true" />
              <span>{tManagerUi('toolbar_reset_btn')}</span>
            </button>
          )}
        </div>
      )}

      {timeHorizon === '30days' && (
        <div className="flex items-center justify-between p-2.5 rounded-xl border border-warning bg-warning-bg text-warning-text text-xs motion-safe:animate-in fade-in">
          <div className="flex items-center gap-2">
            <ShieldAlert size={15} className="text-warning-text shrink-0" aria-hidden="true" />
            <span>
              <strong>{tManagerUi('toolbar_audit_banner_prefix')}</strong> {tManagerUi('toolbar_audit_banner_showing')} <strong>{tManagerUi('toolbar_audit_banner_period')}</strong>{' '}
              {seatFilter !== 'all' ? (
                <strong className="underline">{tManagerUi('toolbar_audit_banner_seat', { seat: seatFilter })}</strong>
              ) : (
                tManagerUi('toolbar_audit_banner_all_seats')
              )}
              {tManagerUi('toolbar_audit_banner_suffix')}
            </span>
          </div>
          <button type="button" onClick={() => setTimeHorizon('all')} className="text-xs font-semibold underline text-warning-text hover:text-text-primary cursor-pointer shrink-0 ml-2">
            {tManagerUi('toolbar_clear_horizon')}
          </button>
        </div>
      )}
    </div>
  );
}
