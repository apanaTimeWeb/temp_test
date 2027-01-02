'use client';
// RESPONSIBILITY: Localized filter bar with search, channel, type, status, date-from/date-to, and reset.

import { MANAGER_WHATSAPP_LOGS_LIMITS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/constants/ManagerCommunicationWhatsappLogsConstants';
import { RotateCcw, Search, X } from 'lucide-react';

interface ManagerCommunicationWhatsappLogsFilterBarProps {
  search: string;
  setSearch: (v: string) => void;
  typeFilter: string;
  setTypeFilter: (v: string) => void;
  channelFilter: string;
  setChannelFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  dateFrom: string;
  setDateFrom: (v: string) => void;
  dateTo: string;
  setDateTo: (v: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  tManagerUi: (k: string) => string;
}

export function ManagerCommunicationWhatsappLogsFilterBar({
  search,
  setSearch,
  typeFilter,
  setTypeFilter,
  channelFilter,
  setChannelFilter,
  statusFilter,
  setStatusFilter,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  hasActiveFilters,
  onResetFilters,
  tManagerUi,
}: ManagerCommunicationWhatsappLogsFilterBarProps) {
  const todayIst = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  return (
    <div data-testid="manager_whatsapp_logs-filter-bar" className="rounded-2xl p-4 border border-border bg-card space-y-3 shadow-card">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2 flex items-center">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="mwl-search"
            name="search"
            data-testid="manager_whatsapp_logs-search-input"
            maxLength={MANAGER_WHATSAPP_LOGS_LIMITS.SEARCH_MAX}
            type="search"
            aria-label={tManagerUi('search_logs_aria')}
            className="w-full min-h-11 py-2 pl-9 pr-12 rounded-xl border border-border bg-surface text-xs text-text-primary outline-none focus:border-border-focus"
            placeholder={tManagerUi('student_name_or_phone')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label={tManagerUi('clear_search')}
              title={tManagerUi('clear_search')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          id="mwl-channel-filter"
          name="channelFilter"
          data-testid="manager_whatsapp_logs-channel-filter"
          className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-surface text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          aria-label={tManagerUi('filter_by_channel_aria')}
        >
          <option value="All">{tManagerUi('all_dispatch_modes')}</option>
          <option value="Server API (1x Auto)">{tManagerUi('dispatch_server_api')}</option>
          <option value="WhatsApp Web (Free)">{tManagerUi('dispatch_whatsapp_web')}</option>
          <option value="Unknown">{tManagerUi('unknown_mode')}</option>
        </select>

        <select
          id="mwl-type-filter"
          name="typeFilter"
          data-testid="manager_whatsapp_logs-type-filter"
          className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-surface text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label={tManagerUi('filter_by_type_aria')}
        >
          <option value="All">{tManagerUi('all_types')}</option>
          <option value="welcome">{tManagerUi('welcome')}</option>
          <option value="fee_reminder">{tManagerUi('fee_reminder')}</option>
          <option value="receipt">{tManagerUi('receipt')}</option>
          <option value="notice">{tManagerUi('notice')}</option>
          <option value="renewal">{tManagerUi('renewal')}</option>
          <option value="test_template">{tManagerUi('test_template')}</option>
          <option value="absentee">{tManagerUi('absentee')}</option>
          <option value="ptp">{tManagerUi('ptp')}</option>
        </select>

        <select
          id="mwl-status-filter"
          name="statusFilter"
          data-testid="manager_whatsapp_logs-status-filter"
          className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-surface text-xs text-text-primary outline-none focus:border-border-focus cursor-pointer"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label={tManagerUi('filter_by_status_aria')}
        >
          <option value="All">{tManagerUi('all_statuses')}</option>
          <option value="Read">{tManagerUi('status_read')}</option>
          <option value="Delivered">{tManagerUi('delivered')}</option>
          <option value="Sent">{tManagerUi('sent')}</option>
          <option value="Pending">{tManagerUi('pending')}</option>
          <option value="Failed">{tManagerUi('failed')}</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border items-end">
        <div>
          <label htmlFor="mwl-date-from" className="block text-xs font-semibold text-text-secondary mb-1">
            {tManagerUi('from')}
          </label>
          <input
            id="mwl-date-from"
            name="dateFrom"
            type="date"
            max={dateTo || todayIst}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-surface text-xs text-text-primary outline-none focus:border-border-focus"
          />
        </div>
        <div>
          <label htmlFor="mwl-date-to" className="block text-xs font-semibold text-text-secondary mb-1">
            {tManagerUi('to')}
          </label>
          <input
            id="mwl-date-to"
            name="dateTo"
            type="date"
            min={dateFrom || undefined}
            max={todayIst}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-surface text-xs text-text-primary outline-none focus:border-border-focus"
          />
        </div>
        <div className="flex items-end">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold bg-danger-bg text-danger-text border border-danger motion-safe:transition-colors cursor-pointer w-full sm:w-auto"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>{tManagerUi('clear_filters_btn')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
