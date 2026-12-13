'use client';
// RESPONSIBILITY: Search input and multi-dimensional filter bar for notification overview with Cyber-Luxury styling.
// FLOW: Overview -> OverviewFilters -> update filter state.

import { Filter, Globe, RotateCcw, Search } from 'lucide-react';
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
  const isFilterActive = targetScopeFilter !== 'ALL' || channelFilter !== 'ALL' || statusFilter !== 'ALL' || searchQuery.trim().length > 0;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-card space-y-3.5">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Box */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input maxLength={100}
            type="text"
            aria-label="Search notifications"
            placeholder="Search by title, recipient, library name or message content..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-input border border-border text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring motion-safe:transition-all"
            data-testid="notif-search-input"
          />
        </div>

        {/* Quick Target Scope Pills */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-border shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTargetScopeFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all ${
              targetScopeFilter === 'ALL'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            All Targets
          </button>
          <button
            type="button"
            onClick={() => setTargetScopeFilter('GLOBAL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all flex items-center gap-1.5 ${
              targetScopeFilter === 'GLOBAL'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-info-text" />
            <span>Global Broadcasts</span>
          </button>
          <button
            type="button"
            onClick={() => setTargetScopeFilter('ACCOUNT_SPECIFIC')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer motion-safe:transition-all flex items-center gap-1.5 ${
              targetScopeFilter === 'ACCOUNT_SPECIFIC'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <Filter className="w-3.5 h-3.5 text-purple-text" />
            <span>Account-Specific</span>
          </button>
        </div>
      </div>

      {/* Secondary dropdown filters */}
      <div className="flex items-center gap-2.5 flex-wrap text-xs pt-2 border-t border-border">
        <span className="text-text-secondary font-medium flex items-center gap-1 text-xs">
          <Filter className="w-3.5 h-3.5 text-primary-text" />
          <span>Filters:</span>
        </span>

        <select
          aria-label="Filter notifications by channel"
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value as never)}
          className="px-3 py-1.5 rounded-xl bg-input border border-border text-text-primary text-xs focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
        >
          <option value="ALL">All Channels (Email, SMS, WhatsApp)</option>
          <option value="EMAIL">Email Only</option>
          <option value="SMS">SMS Only</option>
          <option value="WHATSAPP">WhatsApp Only</option>
        </select>

        <select
          aria-label="Filter notifications by delivery status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as never)}
          className="px-3 py-1.5 rounded-xl bg-input border border-border text-text-primary text-xs focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          <option value="DELIVERED">Delivered</option>
          <option value="SENT">Sent / In-Transit</option>
          <option value="PENDING">Pending in Queue</option>
          <option value="FAILED">Failed</option>
          <option value="BOUNCED">Bounced</option>
        </select>

        {isFilterActive && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface hover:bg-surface-hover text-text-secondary border border-border text-xs font-semibold cursor-pointer motion-safe:transition-all"
          >
            <RotateCcw className="w-3 h-3 text-primary-text" />
            <span>Clear Filters</span>
          </button>
        )}
      </div>
    </div>
  );
}
