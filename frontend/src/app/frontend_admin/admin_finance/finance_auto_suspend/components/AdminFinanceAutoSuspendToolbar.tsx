'use client';
// RESPONSIBILITY: Renders policy configuration banner and student filter toolbar for Auto-Suspend.

import { useEffect, useState } from 'react';
import { Ban, RotateCcw, Search, ShieldAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminFinanceAutoSuspendToolbarProps {
  enabled?: boolean;
  releaseSeatOnSuspend?: boolean;
  daysBeforeSuspend: number;
  maxConsecutiveAbsentDays?: number;
  isMutating: boolean;
  filteredCount: number;
  searchQuery: string;
  shiftFilter: string;
  shiftOptions?: string[];
  overdueFilter: string;
  hasActiveFilters: boolean;
  onToggleGraceDays: () => void;
  onToggleEnabled?: () => void;
  onToggleReleaseSeat?: () => void;
  onSavePolicyThresholds?: (nextDays: number, nextMaxAbsentDays: number) => void;
  onRunAutoSuspend: () => void;
  onSearchChange: (q: string) => void;
  onShiftFilterChange: (shift: string) => void;
  onOverdueFilterChange: (overdue: string) => void;
  onResetFilters: () => void;
  children: React.ReactNode;
}

export function AdminFinanceAutoSuspendToolbar({
  enabled = true,
  releaseSeatOnSuspend = false,
  daysBeforeSuspend,
  maxConsecutiveAbsentDays = 14,
  isMutating,
  filteredCount,
  searchQuery,
  shiftFilter,
  shiftOptions = ['Morning', 'Afternoon', 'Evening', 'Night', 'Full Day'],
  overdueFilter,
  hasActiveFilters,
  onToggleGraceDays,
  onToggleEnabled,
  onToggleReleaseSeat,
  onSavePolicyThresholds,
  onRunAutoSuspend,
  onSearchChange,
  onShiftFilterChange,
  onOverdueFilterChange,
  onResetFilters,
  children,
}: AdminFinanceAutoSuspendToolbarProps) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const [graceDraft, setGraceDraft] = useState(String(daysBeforeSuspend));
  const [absentDraft, setAbsentDraft] = useState(String(maxConsecutiveAbsentDays));
  useEffect(() => { setGraceDraft(String(daysBeforeSuspend)); }, [daysBeforeSuspend]);
  useEffect(() => { setAbsentDraft(String(maxConsecutiveAbsentDays)); }, [maxConsecutiveAbsentDays]);
  const parsedGrace = Number(graceDraft);
  const parsedAbsent = Number(absentDraft);
  const validThresholds = Number.isInteger(parsedGrace) && parsedGrace >= 0 && parsedGrace <= 90 && Number.isInteger(parsedAbsent) && parsedAbsent >= 1 && parsedAbsent <= 90;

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
          {onToggleEnabled ? (
            <button
              type="button"
              disabled={isMutating}
              aria-pressed={enabled}
              onClick={onToggleEnabled}
              className={`inline-flex min-h-11 items-center rounded-xl border px-3 py-1.5 text-xs font-semibold hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer ${enabled ? 'border-success bg-success-bg text-success-text' : 'border-warning bg-warning-bg text-warning-text'}`}
            >
              {enabled ? t('POLICY_ACTIVE') : t('POLICY_PAUSED')}
            </button>
          ) : null}
          {onToggleReleaseSeat ? (
            <button
              type="button"
              disabled={isMutating}
              aria-pressed={releaseSeatOnSuspend}
              onClick={onToggleReleaseSeat}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-highlight px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
            >
              {releaseSeatOnSuspend ? t('RELEASE_SEAT_ON') : t('RELEASE_SEAT_OFF')}
            </button>
          ) : null}
          {onSavePolicyThresholds ? (
            <form
              onSubmit={(e) => { e.preventDefault(); if (validThresholds && !isMutating) onSavePolicyThresholds(parsedGrace, parsedAbsent); }}
              className="flex items-center gap-1.5 flex-wrap"
            >
              <label htmlFor="auto-suspend-grace-input" className="text-xs text-text-secondary">{t('GRACE_LABEL')}</label>
              <input id="auto-suspend-grace-input" type="number" min={0} max={90} value={graceDraft} onChange={(e) => setGraceDraft(e.target.value)} className="w-16 min-h-11 rounded-xl border border-border bg-input px-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('GRACE_DAYS_ARIA')} />
              <label htmlFor="auto-suspend-absent-input" className="text-xs text-text-secondary">{t('ABSENT_LABEL')}</label>
              <input id="auto-suspend-absent-input" type="number" min={1} max={90} value={absentDraft} onChange={(e) => setAbsentDraft(e.target.value)} className="w-16 min-h-11 rounded-xl border border-border bg-input px-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('ABSENT_DAYS_ARIA')} />
              <button type="submit" disabled={isMutating || !validThresholds} className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer">{t('SAVE_POLICY')}</button>
            </form>
          ) : null}
          <button
            type="button"
            disabled={isMutating}
            onClick={onToggleGraceDays}
            className="inline-flex min-h-11 items-center rounded-xl border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
          >
            {t('TOGGLE_GRACE', { days: daysBeforeSuspend === 7 ? 3 : 7 })}
          </button>
          <button
            type="button"
            disabled={isMutating}
            onClick={onRunAutoSuspend}
            className="inline-flex min-h-11 items-center rounded-xl bg-danger px-3 py-1.5 text-xs font-semibold text-on-danger hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
          >
            {t('RUN_AUTO_SUSPEND')}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Ban size={18} className="text-danger-text" aria-hidden="true" />
            <h2 className="text-xl font-bold text-text-primary tracking-tight">{typeof t.has === 'function' && t.has('QUEUE_HEADING') ? t('QUEUE_HEADING') : 'Suspended & At-Risk Queue'}</h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
              <span className="w-1.5 h-1.5 rounded-full bg-danger-text" />
              {t('STUDENTS_UNIT', { count: filteredCount })}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-56">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input id="adm-finance-auto-suspend-toolbar-search-query" name="adm-finance-auto-suspend-toolbar-search-query"
              maxLength={100}
              type="text"
              aria-label={t('SEARCH_PLACEHOLDER')}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('SEARCH_PLACEHOLDER')}
              className="w-full min-h-11 ps-9 pe-10 py-2 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label={t('RESET_FILTERS')}
                onClick={() => onSearchChange('')}
                className="inline-flex min-h-11 min-w-11 items-center justify-center absolute end-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <select id="adm-finance-auto-suspend-toolbar-shift-filter" name="adm-finance-auto-suspend-toolbar-shift-filter"
            aria-label={t('COL_SEAT_SHIFT')}
            value={shiftFilter}
            onChange={(e) => onShiftFilterChange(e.target.value)}
            className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer"
          >
            <option value="all">{t('ALL_SHIFTS')}</option>
            {shiftOptions.map((opt) => {
              const label = opt === 'Morning' ? t('SHIFT_MORNING') : opt === 'Afternoon' ? t('SHIFT_AFTERNOON') : opt === 'Evening' ? t('SHIFT_EVENING') : opt === 'Night' ? t('SHIFT_NIGHT') : opt === 'Full Day' ? t('SHIFT_FULL_DAY') : opt;
              return <option key={opt} value={opt}>{label}</option>;
            })}
          </select>

          <select id="adm-finance-auto-suspend-toolbar-overdue-filter" name="adm-finance-auto-suspend-toolbar-overdue-filter"
            aria-label={t('COL_DAYS_OVERDUE')}
            value={overdueFilter}
            onChange={(e) => onOverdueFilterChange(e.target.value)}
            className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer"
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
              className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-danger-text bg-danger-bg border border-danger cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-opacity hover:opacity-90"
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
