'use client';
// RESPONSIBILITY: Renders policy configuration banner and student filter toolbar for Auto-Suspend.

import { Ban, RotateCcw, Search, ShieldAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinanceAutoSuspendToolbarProps {
  daysBeforeSuspend: number;
  isMutating: boolean;
  filteredCount: number;
  searchQuery: string;
  shiftFilter: string;
  overdueFilter: string;
  hasActiveFilters: boolean;
  onToggleGraceDays: () => void;
  onRunAutoSuspend: () => void;
  onSearchChange: (q: string) => void;
  onShiftFilterChange: (shift: string) => void;
  onOverdueFilterChange: (overdue: string) => void;
  onResetFilters: () => void;
  children: React.ReactNode;
}

export function AdminFinanceAutoSuspendToolbar({
  daysBeforeSuspend,
  isMutating,
  filteredCount,
  searchQuery,
  shiftFilter,
  overdueFilter,
  hasActiveFilters,
  onToggleGraceDays,
  onRunAutoSuspend,
  onSearchChange,
  onShiftFilterChange,
  onOverdueFilterChange,
  onResetFilters,
  children,
}: AdminFinanceAutoSuspendToolbarProps) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');

  return (
    <>
      <div className="p-5 sm:p-6 rounded-2xl border border-border bg-card shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-primary-subtle text-primary-text border border-border-focus shrink-0">
            <ShieldAlert size={20} aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">{t('POLICY_CONFIGURATION')}</h3>
            <p className="text-xs text-text-secondary mt-1 leading-relaxed">
              {t('POLICY_SUMMARY', { days: daysBeforeSuspend })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <span className="text-xs font-semibold text-text-secondary">
            {t('GRACE_PERIOD')}: <strong className="text-text-primary font-bold">{t('DAYS_UNIT', { days: daysBeforeSuspend })}</strong>
          </span>
          <button
            type="button"
            disabled={isMutating}
            onClick={onToggleGraceDays}
            className="inline-flex min-h-11 items-center rounded-xl border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {t('TOGGLE_GRACE', { days: daysBeforeSuspend === 7 ? 3 : 7 })}
          </button>
          <button
            type="button"
            disabled={isMutating}
            onClick={onRunAutoSuspend}
            className="inline-flex min-h-11 items-center rounded-xl bg-danger px-3 py-1.5 text-xs font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {t('RUN_AUTO_SUSPEND')}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Ban size={18} className="text-danger-text" aria-hidden="true" />
            <h2 className="text-xl font-bold text-text-primary tracking-tight">{t('TITLE')}</h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
              <span className="w-1.5 h-1.5 rounded-full bg-danger-text" />
              {t('STUDENTS_UNIT', { count: filteredCount })}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              maxLength={100}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('SEARCH_PLACEHOLDER')}
              className="w-full min-h-11 pl-9 pr-10 py-2 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label={t('RESET_FILTERS')}
                onClick={() => onSearchChange('')}
                className="inline-flex min-h-11 min-w-11 items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <select
            aria-label={t('COL_SEAT_SHIFT')}
            value={shiftFilter}
            onChange={(e) => onShiftFilterChange(e.target.value)}
            className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
          >
            <option value="all">{t('ALL_SHIFTS')}</option>
            <option value="Morning">{t('SHIFT_MORNING')}</option>
            <option value="Afternoon">{t('SHIFT_AFTERNOON')}</option>
            <option value="Evening">{t('SHIFT_EVENING')}</option>
            <option value="Night">{t('SHIFT_NIGHT')}</option>
            <option value="Full Day">{t('SHIFT_FULL_DAY')}</option>
          </select>

          <select
            aria-label={t('COL_DAYS_OVERDUE')}
            value={overdueFilter}
            onChange={(e) => onOverdueFilterChange(e.target.value)}
            className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus cursor-pointer"
          >
            <option value="all">{t('ALL_OVERDUE')}</option>
            <option value="7">{t('OVERDUE_7_DAYS')}</option>
            <option value="14">{t('OVERDUE_14_DAYS')}</option>
            <option value="21">{t('OVERDUE_21_DAYS')}</option>
          </select>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-danger-text bg-danger-bg border border-danger cursor-pointer motion-safe:transition-opacity hover:opacity-90"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>{t('RESET_FILTERS')}</span>
            </button>
          ) : null}
        </div>

        {children}
      </div>
    </>
  );
}
