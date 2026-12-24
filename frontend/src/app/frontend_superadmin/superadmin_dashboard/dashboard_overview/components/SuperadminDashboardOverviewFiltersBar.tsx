'use client';
/** Responsibility: Superadmin Dashboard Filters Bar; drives server-side time range (incl. Custom Date), library, branch, plan, and status filters. */
import { Calendar, RotateCcw, Building, GitBranch, Layers, ShieldAlert } from 'lucide-react';
import type { SuperadminDashboardFilterState } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminDashboardOverviewFiltersBarProps {
  filters: SuperadminDashboardFilterState;
  onChange: (updated: SuperadminDashboardFilterState) => void;
  onReset: () => void;
  accountOptions?: ComboboxOption[];
  branchOptions?: ComboboxOption[];
  planOptions?: ComboboxOption[];
}

const TIME_RANGES: { id: SuperadminDashboardFilterState['timeRange']; label: string }[] = [
  { id: 'all', label: 'All Time' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'custom', label: 'Custom Date' },
];

const DEFAULT_ACCOUNT_OPTIONS: ComboboxOption[] = [{ value: 'all', label: 'All Accounts' }];
const DEFAULT_BRANCH_OPTIONS: ComboboxOption[] = [{ value: 'all', label: 'All Branches' }];
const DEFAULT_PLAN_OPTIONS: ComboboxOption[] = [{ value: 'all', label: 'All Plans' }];

const STATUS_OPTIONS: ComboboxOption[] = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active Only' },
  { value: 'suspended', label: 'Suspended Only' },
  { value: 'setup', label: 'Setup Pending' },
];

export default function SuperadminDashboardOverviewFiltersBar({
  filters,
  onChange,
  onReset,
  accountOptions = DEFAULT_ACCOUNT_OPTIONS,
  branchOptions = DEFAULT_BRANCH_OPTIONS,
  planOptions = DEFAULT_PLAN_OPTIONS,
}: SuperadminDashboardOverviewFiltersBarProps) {
  const isFiltered =
    filters.timeRange !== 'all' ||
    filters.account !== 'all' ||
    filters.branch !== 'all' ||
    filters.plan !== 'all' ||
    filters.status !== 'all';

  const invalidDateRange =
    filters.timeRange === 'custom' &&
    Boolean(filters.startDate) &&
    Boolean(filters.endDate) &&
    filters.startDate > filters.endDate;

  return (
    <section
      aria-label="Dashboard Metric Filters"
      className="w-full mb-6 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-border pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary-subtle border border-border text-primary-text">
              <Calendar size={15} strokeWidth={2} aria-hidden="true" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Time Range:</span>
            <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Time range filter">
              {TIME_RANGES.map((range) => {
                const isActive = filters.timeRange === range.id;
                return (
                  <button
                    key={range.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() =>
                      onChange({
                        ...filters,
                        timeRange: range.id,
                        startDate: range.id === 'custom' ? filters.startDate : '',
                        endDate: range.id === 'custom' ? filters.endDate : '',
                      })
                    }
                    className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                      isActive
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-hover border border-border'
                    }`}
                  >
                    {range.label}
                  </button>
                );
              })}
            </div>
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-danger-text bg-danger-bg border border-border hover:opacity-90 motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer self-end md:self-auto"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {filters.timeRange === 'custom' && (
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 p-3 rounded-xl border border-border bg-surface">
            <div className="flex-1 min-w-0">
              <label htmlFor="filter-start-date" className="block text-xs font-semibold text-text-secondary mb-1">
                Start Date
              </label>
              <input
                id="filter-start-date"
                name="startDate"
                type="date"
                value={filters.startDate}
                max={filters.endDate || undefined}
                onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
                aria-invalid={invalidDateRange}
                className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div className="flex-1 min-w-0">
              <label htmlFor="filter-end-date" className="block text-xs font-semibold text-text-secondary mb-1">
                End Date
              </label>
              <input
                id="filter-end-date"
                name="endDate"
                type="date"
                value={filters.endDate}
                min={filters.startDate || undefined}
                onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
                aria-invalid={invalidDateRange}
                className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            {invalidDateRange ? (
              <p role="alert" className="text-xs font-semibold text-danger-text sm:pb-3">
                Start date must be on or before end date.
              </p>
            ) : !filters.startDate || !filters.endDate ? (
              <p className="text-xs text-text-secondary sm:pb-3">
                Select both dates to apply custom range.
              </p>
            ) : null}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <label htmlFor="filter-account" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <Building size={12} className="text-primary-text" aria-hidden="true" />
              <span>Account (Library)</span>
            </label>
            <SearchableCombobox
              id="filter-account"
              options={accountOptions}
              value={filters.account}
              onChange={(val) => onChange({ ...filters, account: val || 'all' })}
              placeholder="All Accounts"
              searchPlaceholder="Search account..."
              clearable={false}
              countLabel="accounts"
            />
          </div>

          <div className="relative">
            <label htmlFor="filter-branch" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <GitBranch size={12} className="text-info-text" aria-hidden="true" />
              <span>Branch</span>
            </label>
            <SearchableCombobox
              id="filter-branch"
              options={branchOptions}
              value={filters.branch}
              onChange={(val) => onChange({ ...filters, branch: val || 'all' })}
              placeholder="All Branches"
              searchPlaceholder="Search branch..."
              clearable={false}
              countLabel="branches"
            />
          </div>

          <div className="relative">
            <label htmlFor="filter-plan" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <Layers size={12} className="text-purple-text" aria-hidden="true" />
              <span>Plan Tier</span>
            </label>
            <SearchableCombobox
              id="filter-plan"
              options={planOptions}
              value={filters.plan}
              onChange={(val) => onChange({ ...filters, plan: val || 'all' })}
              placeholder="All Plans"
              searchPlaceholder="Search plan..."
              clearable={false}
              countLabel="plans"
            />
          </div>

          <div className="relative">
            <label htmlFor="filter-status" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <ShieldAlert size={12} className="text-warning-text" aria-hidden="true" />
              <span>Account Status</span>
            </label>
            <SearchableCombobox
              id="filter-status"
              options={STATUS_OPTIONS}
              value={filters.status}
              onChange={(val) => onChange({ ...filters, status: val || 'all' })}
              placeholder="All Statuses"
              searchPlaceholder="Search status..."
              clearable={false}
              countLabel="statuses"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
