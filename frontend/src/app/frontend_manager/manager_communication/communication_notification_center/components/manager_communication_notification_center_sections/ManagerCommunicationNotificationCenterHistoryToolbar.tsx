'use client';
// RESPONSIBILITY: Localized multi-filter toolbar for notification history (search, type, channel, status, reset).

import '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_styles/ManagerCommunicationNotificationCenterManager_notification_center.css';
import { MANAGER_NOTIFICATION_CENTER_LIMITS } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import { Filter, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationNotificationCenterHistoryToolbarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  typeFilter: string;
  setTypeFilter: (val: string) => void;
  channelFilter: string;
  setChannelFilter: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function ManagerCommunicationNotificationCenterHistoryToolbar({
  searchQuery,
  setSearchQuery,
  typeFilter,
  setTypeFilter,
  channelFilter,
  setChannelFilter,
  statusFilter,
  setStatusFilter,
  hasActiveFilters,
  onResetFilters,
}: ManagerCommunicationNotificationCenterHistoryToolbarProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');

  const channelButtons = [
    { id: 'all', label: tUi('all_channels'), activeClass: 'mnc-chip--indigo-sm' },
    { id: 'WhatsApp', label: tUi('whatsapp'), activeClass: 'mnc-chip--emerald' },
    { id: 'SMS', label: tUi('sms'), activeClass: 'mnc-chip--amber' },
    { id: 'Email', label: tUi('email'), activeClass: 'mnc-chip--sky' },
  ];

  const statusButtons = [
    { id: 'all', label: tUi('all_status'), activeClass: 'mnc-chip--indigo-sm' },
    { id: 'Delivered', label: tUi('delivered'), activeClass: 'mnc-chip--emerald' },
    { id: 'Failed', label: tUi('failed'), activeClass: 'mnc-chip--rose' },
  ];

  return (
    <div className="p-3.5 sm:p-4 rounded-2xl bg-surface border border-border flex flex-col gap-3">
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1 min-w-[200px] flex items-center">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none z-10"
            aria-hidden="true"
          />
          <input
            maxLength={MANAGER_NOTIFICATION_CENTER_LIMITS.SEARCH_MAX}
            type="search"
            aria-label={tUi('search_history_aria')}
            placeholder={tUi('search_history_placeholder')}
            className="mgr-input mgr-input-with-icon pr-10 text-xs sm:text-sm bg-card"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center text-text-secondary hover:text-text-primary rounded-md z-10 cursor-pointer"
              aria-label={tUi('clear_search')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label={tUi('filter_by_message_type')}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="mgr-select text-xs sm:text-sm min-w-[160px] bg-card cursor-pointer"
          >
            <option value="all">{tUi('all_types')}</option>
            <option value="Due reminder">{tUi('due_reminder')}</option>
            <option value="Overdue reminder">{tUi('overdue_reminder')}</option>
            <option value="Membership expiry reminder">{tUi('membership_expiry_reminder')}</option>
            <option value="Reservation ready">{tUi('reservation_ready')}</option>
            <option value="Manual member notification">{tUi('manual_member_notification')}</option>
            <option value="Announcement">{tUi('tab_announcements')}</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-danger-text hover:border-danger hover:bg-danger-bg cursor-pointer motion-safe:transition-colors whitespace-nowrap"
              title={tUi('reset_filters_title')}
            >
              <X size={14} aria-hidden="true" />
              <span>{tUi('reset_btn')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-text-secondary flex items-center gap-1 mr-1">
            <Filter size={12} aria-hidden="true" />
            <span>{tUi('channel_filter_label')}</span>
          </span>
          {channelButtons.map((ch) => {
            const isSelected = channelFilter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setChannelFilter(ch.id)}
                className={`inline-flex min-h-11 items-center gap-1.5 px-3 rounded-xl text-xs font-semibold motion-safe:transition-colors cursor-pointer border ${
                  isSelected
                    ? `${ch.activeClass} font-bold`
                    : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-focus'
                }`}
              >
                <span>{ch.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-text-secondary mr-1">{tUi('status_label')}</span>
          {statusButtons.map((st) => {
            const isSelected = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setStatusFilter(st.id)}
                className={`inline-flex min-h-11 items-center gap-1.5 px-3 rounded-xl text-xs font-semibold motion-safe:transition-colors cursor-pointer border ${
                  isSelected
                    ? `${st.activeClass} font-bold`
                    : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border-focus'
                }`}
              >
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
