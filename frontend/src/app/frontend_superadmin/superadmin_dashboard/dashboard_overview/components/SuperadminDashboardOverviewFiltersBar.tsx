'use client';
/** Responsibility: Superadmin Dashboard Filters Bar; provides time-range and multi-dimensional filtering across libraries, branches, plans, and statuses. */
import { Calendar, Filter, RotateCcw, Building, GitBranch, Layers, ShieldAlert } from 'lucide-react';
import type { SuperadminDashboardFilterState } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/types/SuperadminDashboardOverviewTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminDashboardOverviewFiltersBarProps {
  filters: SuperadminDashboardFilterState;
  onChange: (updated: SuperadminDashboardFilterState) => void;
  onReset: () => void;
}

const TIME_RANGES: { id: SuperadminDashboardFilterState['timeRange']; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'this_month', label: 'This Month' },
  { id: 'custom', label: 'Custom Date' },
];

const ACCOUNT_OPTIONS = [
  { value: 'all', label: 'All Accounts' },
  { value: 'apex', label: 'Apex Library Chain' },
  { value: 'gyanganga', label: 'Gyan Ganga Study Hub' },
  { value: 'central', label: 'Central Reading Spaces' },
  { value: 'successpoint', label: 'Success Point Library' },
  { value: 'elite', label: 'Elite Knowledge Center' },
];

const BRANCH_OPTIONS = [
  { value: 'all', label: 'All Branches' },
  { value: 'noida', label: 'Noida Sector 62' },
  { value: 'civillines', label: 'Civil Lines Prayagraj' },
  { value: 'fcroad', label: 'FC Road Pune' },
  { value: 'cscheme', label: 'C-Scheme Jaipur' },
  { value: 'vijaynagar', label: 'Vijay Nagar Indore' },
];

const PLAN_OPTIONS = [
  { value: 'all', label: 'All Plans' },
  { value: 'starter', label: 'Starter Tier' },
  { value: 'pro', label: 'Pro Tier' },
  { value: 'enterprise', label: 'Enterprise Tier' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active Only' },
  { value: 'suspended', label: 'Suspended Only' },
  { value: 'setup', label: 'Setup Pending' },
];

export default function SuperadminDashboardOverviewFiltersBar({
  filters,
  onChange,
  onReset,
}: SuperadminDashboardOverviewFiltersBarProps) {
  const isFiltered =
    filters.timeRange !== '30d' ||
    filters.account !== 'all' ||
    filters.branch !== 'all' ||
    filters.plan !== 'all' ||
    filters.status !== 'all';

  return (
    <section
      aria-label="Dashboard Metric Filters"
      className="w-full mb-6 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card"
    >
      <div className="flex flex-col gap-4">
        {/* Top Row: Time Range Pills & Reset */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-border pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary-subtle border border-border text-primary-text">
              <Calendar size={15} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">Time Range:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {TIME_RANGES.map((range) => {
                const isActive = filters.timeRange === range.id;
                return (
                  <button
                    key={range.id}
                    type="button"
                    onClick={() => onChange({ ...filters, timeRange: range.id })}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer ${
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

          {/* Reset Filters Action */}
          {isFiltered && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-danger-text bg-danger-bg border border-border hover:opacity-90 motion-safe:transition-all cursor-pointer self-end md:self-auto"
            >
              <RotateCcw size={12} />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Bottom Row: Multi-Dimension Filters (Account, Branch, Plan, Status) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Account Filter */}
          <div className="relative">
            <label htmlFor="filter-account" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <Building size={12} className="text-primary-text" />
              <span>Account (Library)</span>
            </label>
            <SearchableCombobox
              id="filter-account"
              options={ACCOUNT_OPTIONS.map((opt): ComboboxOption => ({ value: opt.value, label: opt.label }))}
              value={filters.account}
              onChange={(val) => onChange({ ...filters, account: val })}
              placeholder="All Accounts"
              searchPlaceholder="Search account..."
              clearable={false}
              countLabel="accounts"
            />
          </div>

          {/* Branch Filter */}
          <div className="relative">
            <label htmlFor="filter-branch" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <GitBranch size={12} className="text-info-text" />
              <span>Branch</span>
            </label>
            <SearchableCombobox
              id="filter-branch"
              options={BRANCH_OPTIONS.map((opt): ComboboxOption => ({ value: opt.value, label: opt.label }))}
              value={filters.branch}
              onChange={(val) => onChange({ ...filters, branch: val })}
              placeholder="All Branches"
              searchPlaceholder="Search branch..."
              clearable={false}
              countLabel="branches"
            />
          </div>

          {/* Plan Filter */}
          <div className="relative">
            <label htmlFor="filter-plan" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <Layers size={12} className="text-purple-text" />
              <span>Plan Tier</span>
            </label>
            <SearchableCombobox
              id="filter-plan"
              options={PLAN_OPTIONS.map((opt): ComboboxOption => ({ value: opt.value, label: opt.label }))}
              value={filters.plan}
              onChange={(val) => onChange({ ...filters, plan: val })}
              placeholder="All Plans"
              searchPlaceholder="Search plan..."
              clearable={false}
              countLabel="plans"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <label htmlFor="filter-status" className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary mb-1">
              <ShieldAlert size={12} className="text-warning-text" />
              <span>Account Status</span>
            </label>
            <SearchableCombobox
              id="filter-status"
              options={STATUS_OPTIONS.map((opt): ComboboxOption => ({ value: opt.value, label: opt.label }))}
              value={filters.status}
              onChange={(val) => onChange({ ...filters, status: val })}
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
