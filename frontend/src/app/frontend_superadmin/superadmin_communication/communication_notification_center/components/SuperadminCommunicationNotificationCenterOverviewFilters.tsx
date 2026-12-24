'use client';
// RESPONSIBILITY: Search input and multi-dimensional filter bar for notification overview with Cyber-Luxury styling.
// FLOW: Overview -> OverviewFilters -> update filter state.

import { useEffect, useState } from 'react';
import { Filter, Globe, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type {
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationTargetScope,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';

interface OverviewFiltersProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  targetScopeFilter: NotificationTargetScope | 'ALL';
  setTargetScopeFilter: (s: NotificationTargetScope | 'ALL') => void;
  channelFilter: NotificationChannel | 'ALL';
  setChannelFilter: (c: NotificationChannel | 'ALL') => void;
  statusFilter: NotificationDeliveryStatus | 'ALL';
  setStatusFilter: (st: NotificationDeliveryStatus | 'ALL') => void;
  resetFilters: () => void;
}

export function SuperadminCommunicationNotificationCenterOverviewFilters({
  searchQuery,
  setSearchQuery,
  targetScopeFilter,
  setTargetScopeFilter,
  channelFilter,
  setChannelFilter,
  statusFilter,
  setStatusFilter,
  resetFilters,
}: OverviewFiltersProps) {
  const t = useTranslations('SUPERADMIN_NOTIFICATION_CENTER');
  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localSearch !== searchQuery) setSearchQuery(localSearch);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [localSearch, searchQuery, setSearchQuery]);

  const isFilterActive = targetScopeFilter !== 'ALL' || channelFilter !== 'ALL' || statusFilter !== 'ALL' || localSearch.trim().length > 0;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-card space-y-3.5">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Box */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary" aria-hidden="true" />
          <input
            id="notif-overview-search"
            name="searchQuery"
            maxLength={100}
            type="text"
            aria-label={t('FILTER_SEARCH_ARIA')}
            placeholder={t('FILTER_SEARCH_PLACEHOLDER')}
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="min-h-11 w-full pl-10 pr-4 py-2.5 rounded-xl bg-input border border-border text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring motion-safe:transition-all"
            data-testid="notif-search-input"
          />
        </div>

        {/* Quick Target Scope Pills */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-border shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTargetScopeFilter('ALL')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              targetScopeFilter === 'ALL'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            {t('FILTER_ALL_TARGETS')}
          </button>
          <button
            type="button"
            onClick={() => setTargetScopeFilter('GLOBAL')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all flex items-center gap-1.5 ${
              targetScopeFilter === 'GLOBAL'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-info-text" aria-hidden="true" />
            <span>{t('FILTER_GLOBAL')}</span>
          </button>
          <button
            type="button"
            onClick={() => setTargetScopeFilter('ACCOUNT_SPECIFIC')}
            className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all flex items-center gap-1.5 ${
              targetScopeFilter === 'ACCOUNT_SPECIFIC'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <Filter className="w-3.5 h-3.5 text-purple-text" aria-hidden="true" />
            <span>{t('FILTER_ACCOUNT')}</span>
          </button>
        </div>
      </div>

      {/* Secondary dropdown filters */}
      <div className="flex items-center gap-2.5 flex-wrap text-xs pt-2 border-t border-border">
        <span className="text-text-secondary font-medium flex items-center gap-1 text-xs">
          <Filter className="w-3.5 h-3.5 text-primary-text" aria-hidden="true" />
          <span>{t('FILTER_LABEL')}</span>
        </span>

        <select
          id="notif-overview-channel"
          name="channelFilter"
          aria-label={t('FILTER_CHANNEL_ARIA')}
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value as never)}
          className="min-h-11 px-3 py-1.5 rounded-xl bg-input border border-border text-text-primary text-xs focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
        >
          <option value="ALL">{t('FILTER_ALL_CHANNELS')}</option>
          <option value="EMAIL">{t('FILTER_EMAIL_ONLY')}</option>
          <option value="SMS">{t('FILTER_SMS_ONLY')}</option>
          <option value="WHATSAPP">{t('FILTER_WA_ONLY')}</option>
        </select>

        <select
          id="notif-overview-status"
          name="statusFilter"
          aria-label={t('FILTER_STATUS_ARIA')}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as never)}
          className="min-h-11 px-3 py-1.5 rounded-xl bg-input border border-border text-text-primary text-xs focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
        >
          <option value="ALL">{t('FILTER_ALL_STATUSES')}</option>
          <option value="DISPATCHED">{t('FILTER_DISPATCHED')}</option>
          <option value="DELIVERED">{t('FILTER_DELIVERED')}</option>
          <option value="SENT">{t('FILTER_SENT')}</option>
          <option value="PENDING">{t('FILTER_PENDING')}</option>
          <option value="FAILED">{t('FILTER_FAILED')}</option>
          <option value="BOUNCED">{t('FILTER_BOUNCED')}</option>
        </select>

        {isFilterActive && (
          <button
            type="button"
            onClick={() => { setLocalSearch(''); resetFilters(); }}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover text-text-secondary border border-border text-xs font-semibold cursor-pointer motion-safe:transition-all"
          >
            <RotateCcw className="w-3 h-3 text-primary-text" aria-hidden="true" />
            <span>{t('FILTER_CLEAR')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
