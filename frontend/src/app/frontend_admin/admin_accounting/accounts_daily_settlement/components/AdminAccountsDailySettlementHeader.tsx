// RESPONSIBILITY: Responsive header & date filter bar for daily cash settlements.
'use client';

import { Building2, Calendar, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminAccountsDailySettlementHeaderProps {
  dateMode: 'all' | 'today' | 'yesterday' | 'custom';
  setDateMode: (mode: 'all' | 'today' | 'yesterday' | 'custom') => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  todayStr: string;
  yesterdayStr: string;
  dateModeLabel: string;
  filteredCount: number;
  onRecordSettlement?: () => void;
}

export function AdminAccountsDailySettlementHeader({
  dateMode,
  setDateMode,
  selectedDate,
  setSelectedDate,
  todayStr,
  yesterdayStr,
  dateModeLabel,
  filteredCount,
  onRecordSettlement,
}: AdminAccountsDailySettlementHeaderProps) {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');

  const btnCls = (active: boolean) =>
    `inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
      active ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
    }`;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-info-bg px-2.5 py-0.5 text-xs font-semibold text-info-text">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('BREADCRUMB')}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">{t('TITLE')}</h1>
          <p className="text-sm text-text-secondary">{t('SUBTITLE')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-surface-highlight p-2 shadow-card">
          <div className="flex flex-wrap items-center rounded-lg bg-card p-1 border border-border gap-1">
            <button type="button" onClick={() => setDateMode('all')} className={btnCls(dateMode === 'all')}>
              {t('DATE_ALL')}
            </button>
            <button
              type="button"
              onClick={() => {
                setDateMode('today');
                setSelectedDate(todayStr);
              }}
              className={btnCls(dateMode === 'today')}
            >
              {t('DATE_TODAY')}
            </button>
            <button
              type="button"
              onClick={() => {
                setDateMode('yesterday');
                setSelectedDate(yesterdayStr);
              }}
              className={btnCls(dateMode === 'yesterday')}
            >
              {t('DATE_YESTERDAY')}
            </button>
            <button type="button" onClick={() => setDateMode('custom')} className={btnCls(dateMode === 'custom')}>
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {t('DATE_PICK')}
            </button>
          </div>
          {dateMode === 'custom' && (
            <input id="adm-accounts-daily-settlement-header-selected-date" name="adm-accounts-daily-settlement-header-selected-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label={t('DATE_PICK')}
              className="min-h-11 rounded-lg border border-border-input bg-input px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          )}
          <div className="text-xs font-medium text-text-secondary sm:border-s sm:border-border sm:ps-2.5 sm:ms-0.5">
            {dateModeLabel}
            <span className="ms-1.5 text-text-secondary">· {t('RECORDS_COUNT', { count: filteredCount })}</span>
          </div>
          {onRecordSettlement ? (
            <button
              type="button"
              data-testid="admin_accounts_daily_settlement-record-btn"
              onClick={onRecordSettlement}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{typeof t.has === 'function' && t.has('RECORD_BTN') ? t('RECORD_BTN') : 'Record Settlement'}</span>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default AdminAccountsDailySettlementHeader;
