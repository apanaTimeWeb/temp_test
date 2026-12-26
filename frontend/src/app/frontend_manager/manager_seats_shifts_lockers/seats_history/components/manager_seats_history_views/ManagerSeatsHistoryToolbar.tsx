'use client';

import { Calendar, Download, History, RotateCcw, Search, ShieldAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export interface ManagerSeatsHistoryToolbarProps {
  filteredCount: number;
  timeHorizon: 'all' | '7days' | '30days' | '90days';
  setTimeHorizon: (value: 'all' | '7days' | '30days' | '90days') => void;
  searchScope: 'all' | 'studentName' | 'seatNo' | 'smartId';
  setSearchScope: (value: 'all' | 'studentName' | 'seatNo' | 'smartId') => void;
  search: string;
  setSearch: (value: string) => void;
  seatFilter: string;
  setSeatFilter: (value: string) => void;
  seatOptions: string[];
  shiftOptions?: string[];
  reasonOptions?: string[];
  shiftFilter: string;
  setShiftFilter: (value: string) => void;
  reasonFilter: string;
  setReasonFilter: (value: string) => void;
  dateFrom: string;
  setDateFrom: (value: string) => void;
  dateTo: string;
  setDateTo: (value: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onOpenAuditModal: () => void;
}

/** Unified 2-tier filter, search, export, and incident-audit toolbar for Seat History. */
export function ManagerSeatsHistoryToolbar({
  filteredCount,
  timeHorizon,
  setTimeHorizon,
  searchScope,
  setSearchScope,
  search,
  setSearch,
  seatFilter,
  setSeatFilter,
  seatOptions,
  shiftOptions = [],
  reasonOptions = ['Admission', 'Shift Change', 'Seat Change'],
  shiftFilter,
  setShiftFilter,
  reasonFilter,
  setReasonFilter,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  onOpenAuditModal,
}: ManagerSeatsHistoryToolbarProps) {
  const tManagerUi = useTranslations('manager.manager_seat_history.ui');

  return (
    <div className="flex flex-col gap-4 p-4 rounded-2xl bg-card border border-border shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle text-text-primary flex items-center justify-center shrink-0">
            <History size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-text-primary">{tManagerUi('seat_history')}</h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface text-text-primary border border-border">
                {filteredCount} {filteredCount === 1 ? 'record' : 'records'}
              </span>
              {timeHorizon === '30days' && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-warning-bg text-warning border border-warning">
                  Past 1 Month Active
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-0.5">
              {tManagerUi('complete_occupancy_history_for_every_seat')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="manager-seat-history-audit-modal-btn"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-bold py-1.5 px-3 rounded-xl border border-warning bg-warning-bg hover:opacity-90 text-warning motion-safe:transition-colors cursor-pointer"
            onClick={onOpenAuditModal}
            title="Audit past 1 month occupants of a seat for damage or theft complaints"
          >
            <ShieldAlert size={14} /> Audit Seat Incident (Past 1 Month)
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            onClick={onExportCsv}
          >
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        <div className="flex items-center gap-1.5 flex-1 min-w-0 sm:min-w-[280px]">
          <select id="seatshistorytoolbar_searchscope_1"
            name="searchScope"
            aria-label="Search Scope"
            data-testid="manager-seats-search-scope"
            className="bg-surface text-text-primary text-xs font-semibold px-2 min-h-11 rounded-xl border border-border hover:border-primary focus:ring-1 focus:ring-primary motion-safe:transition-colors cursor-pointer shrink-0"
            value={searchScope}
            onChange={(e) => setSearchScope(e.target.value as 'all' | 'studentName' | 'seatNo' | 'smartId')}
          >
            <option value="all">🔍 All Fields</option>
            <option value="studentName">👤 Student Name</option>
            <option value="seatNo">🪑 Seat No</option>
            <option value="smartId">💳 Smart ID</option>
          </select>

          <div className="relative flex-1 min-w-0">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-primary pointer-events-none" />
            <input
              id="seat-history-search"
              name="search"
              maxLength={100}
              aria-label={tManagerUi('search_by_student_name_or_id')}
              data-testid="manager-seats-history-search-input"
              type="search"
              placeholder={
                searchScope === 'studentName'
                  ? 'Search by Student Name (e.g. Rahul, Priya)...'
                  : searchScope === 'seatNo'
                    ? 'Search by Seat No (e.g. S-001)...'
                    : searchScope === 'smartId'
                      ? 'Search by Smart ID (e.g. TEST-001)...'
                      : 'Search by Student Name, Seat No, Smart ID...'
              }
              className="mgr-input !pl-9 pr-8 text-xs w-full h-9 rounded-xl border border-border bg-surface text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-1 focus:ring-primary"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-danger hover:opacity-80 rounded-full motion-safe:transition-colors cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="manager-quick-past-1-month-btn"
            onClick={() => setTimeHorizon(timeHorizon === '30days' ? 'all' : '30days')}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 h-9 rounded-xl border motion-safe:transition-all cursor-pointer shrink-0 ${
              timeHorizon === '30days'
                ? 'bg-warning-bg text-warning border-warning shadow-sm ring-1 ring-warning'
                : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:border-warning'
            }`}
            title="Filter to Past 1 Month Occupants (Audit mode for damage or theft)"
          >
            <Calendar size={13} className={timeHorizon === '30days' ? 'text-warning' : 'text-text-secondary'} />
            <span>Past 1 Month</span>
          </button>

          <select id="seatshistorytoolbar_timehorizon_2"
            name="timeHorizon"
            aria-label="Filter by Time Horizon"
            data-testid="manager-seats-time-horizon"
            className="bg-surface text-text-primary text-xs font-semibold px-2.5 min-h-11 rounded-xl border border-border hover:border-primary focus:ring-1 focus:ring-primary motion-safe:transition-colors cursor-pointer shrink-0"
            value={timeHorizon}
            onChange={(e) => setTimeHorizon(e.target.value as 'all' | '7days' | '30days' | '90days')}
          >
            <option value="all">🗓️ All Recorded Time</option>
            <option value="30days">🗓️ Past 1 Month (30 Days)</option>
            <option value="7days">⚡ Past 7 Days</option>
            <option value="90days">📅 Past 3 Months</option>
          </select>

          <div className="min-w-[140px] shrink-0">
            <SearchableCombobox
              aria-label={tManagerUi('filter_by_seat')}
              data-testid="manager-seats-history-seat-filter"
              options={[
                { value: 'all', label: `🪑 ${tManagerUi('all_seats')}` },
                ...seatOptions.map((seatNo): ComboboxOption => ({
                  value: seatNo,
                  label: seatNo,
                })),
              ]}
              value={seatFilter}
              onChange={setSeatFilter}
              placeholder={tManagerUi('all_seats')}
              searchPlaceholder="Search seat..."
              clearable={false}
              countLabel="seats"
            />
          </div>

          <select id="seatshistorytoolbar_shiftfilter_3" name="shiftFilter" aria-label="Filter by Shift" className="bg-surface text-text-primary text-xs font-semibold px-2.5 min-h-11 rounded-xl border border-border hover:border-primary focus:ring-1 focus:ring-primary motion-safe:transition-colors cursor-pointer shrink-0" value={shiftFilter} onChange={(e) => setShiftFilter(e.target.value)}>
            <option value="all">⏱️ All Shifts</option>
            {shiftOptions.map((sh) => (
              <option key={sh} value={sh}>{sh}</option>
            ))}
          </select>

          <select id="seatshistorytoolbar_reasonfilter_4" name="reasonFilter" aria-label="Filter by Reason" className="bg-surface text-text-primary text-xs font-semibold px-2.5 min-h-11 rounded-xl border border-border hover:border-primary focus:ring-1 focus:ring-primary motion-safe:transition-colors cursor-pointer shrink-0" value={reasonFilter} onChange={(e) => setReasonFilter(e.target.value)}>
            <option value="all">📋 All Reasons</option>
            {reasonOptions.map((rs) => (
              <option key={rs} value={rs}>{rs}</option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-border bg-surface text-xs shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">From:</span>
            <input id="seat-history-date-from" name="dateFrom" maxLength={100} aria-label={tManagerUi('date_from')} type="date" className="bg-transparent text-text-primary text-xs focus:outline-none cursor-pointer" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>

          <div className="flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-border bg-surface text-xs shrink-0">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">To:</span>
            <input id="seat-history-date-to" name="dateTo" maxLength={100} aria-label={tManagerUi('date_to')} type="date" className="bg-transparent text-text-primary text-xs focus:outline-none cursor-pointer" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>

          {hasActiveFilters && (
            <button type="button" onClick={onResetFilters} className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 h-9 rounded-xl border border-danger bg-danger-bg text-danger hover:opacity-90 motion-safe:transition-opacity cursor-pointer shrink-0" title="Reset all filters">
              <RotateCcw size={13} className="shrink-0 text-danger" /><span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {timeHorizon === '30days' && (
        <div className="flex items-center justify-between p-2.5 rounded-xl border border-warning bg-warning-bg text-warning text-xs motion-safe:animate-in fade-in">
          <div className="flex items-center gap-2">
            <ShieldAlert size={15} className="text-warning shrink-0" />
            <span>
              <strong>Incident Audit Filter Active:</strong> Showing occupants from the <strong>Past 1 Month (30 Days)</strong>
              {seatFilter !== 'all' ? (<>{' '}specifically on <strong className="underline">Seat {seatFilter}</strong></>) : (' across all seats')}
              . Use this roster to investigate broken seats or theft reports.
            </span>
          </div>
          <button type="button" onClick={() => setTimeHorizon('all')} className="text-xs font-semibold underline text-warning hover:text-text-primary cursor-pointer shrink-0 ml-2">
            Clear 1-Month Horizon
          </button>
        </div>
      )}
    </div>
  );
}
