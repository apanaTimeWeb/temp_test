'use client';

import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { AlertCircle, CheckCheck, Clock, MessageSquare, RotateCcw, Search, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface AdminCommunicationWhatsappLogsFilterBarProps {
  visibleLogs: readonly AdminCommunicationWhatsappLog[];
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  typeFilter: string;
  setTypeFilter: (type: string) => void;
  dispatchModeFilter: string;
  setDispatchModeFilter: (mode: string) => void;
  dateFrom: string;
  setDateFrom: (date: string) => void;
  dateTo: string;
  setDateTo: (date: string) => void;
  searchInput: string;
  setSearchInput: (query: string) => void;
  hasActiveFilters: boolean;
  clearAllFilters: () => void;
}

export function AdminCommunicationWhatsappLogsFilterBar({
  visibleLogs,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
  dispatchModeFilter,
  setDispatchModeFilter,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  searchInput,
  setSearchInput,
  hasActiveFilters,
  clearAllFilters,
}: AdminCommunicationWhatsappLogsFilterBarProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  const statusChips = [
    {
      id: 'All',
      label: t('WHATSAPP_STATUS_ALL'),
      count: visibleLogs.length,
      icon: MessageSquare,
      selectedBox: 'bg-primary border-primary text-on-primary shadow-md',
      iconClass: 'text-on-primary',
      unselectedBox: 'bg-surface border-border text-text-secondary hover:bg-surface-hover hover:text-text-primary',
      selectedBadge: 'bg-surface text-text-primary font-extrabold border-border',
      unselectedBadge: 'bg-card border-border text-text-secondary font-bold',
    },
    {
      id: 'Delivered',
      label: t('WHATSAPP_STATUS_DELIVERED'),
      count: visibleLogs.filter((l) => l.status === 'Delivered').length,
      icon: CheckCheck,
      selectedBox: 'bg-success border-success text-on-success shadow-md',
      iconClass: 'text-on-success',
      unselectedBox: 'bg-success-bg border-success text-success-text hover:opacity-90',
      selectedBadge: 'bg-surface text-text-primary font-extrabold border-border',
      unselectedBadge: 'bg-card border-success text-success-text font-bold',
    },
    {
      id: 'Read',
      label: t('WHATSAPP_STATUS_READ'),
      count: visibleLogs.filter((l) => l.status === 'Read').length,
      icon: CheckCheck,
      selectedBox: 'bg-success border-success text-on-success shadow-md',
      iconClass: 'text-on-success',
      unselectedBox: 'bg-success-bg border-success text-success-text hover:opacity-90',
      selectedBadge: 'bg-surface text-text-primary font-extrabold border-border',
      unselectedBadge: 'bg-card border-success text-success-text font-bold',
    },
    {
      id: 'Sent',
      label: t('WHATSAPP_STATUS_SENT'),
      count: visibleLogs.filter((l) => l.status === 'Sent').length,
      icon: Send,
      selectedBox: 'bg-info border-info text-on-info shadow-md',
      iconClass: 'text-on-info',
      unselectedBox: 'bg-info-bg border-info text-info-text hover:opacity-90',
      selectedBadge: 'bg-surface text-text-primary font-extrabold border-border',
      unselectedBadge: 'bg-card border-info text-info-text font-bold',
    },
    {
      id: 'Pending',
      label: t('WHATSAPP_STATUS_PENDING'),
      count: visibleLogs.filter((l) => l.status === 'Pending').length,
      icon: Clock,
      selectedBox: 'bg-warning border-warning text-on-warning shadow-md',
      iconClass: 'text-on-warning',
      unselectedBox: 'bg-warning-bg border-warning text-warning-text hover:opacity-90',
      selectedBadge: 'bg-surface text-text-primary font-extrabold border-border',
      unselectedBadge: 'bg-card border-warning text-warning-text font-bold',
    },
    {
      id: 'Failed',
      label: t('WHATSAPP_STATUS_FAILED'),
      count: visibleLogs.filter((l) => l.status === 'Failed').length,
      icon: AlertCircle,
      selectedBox: 'bg-danger border-danger text-on-danger shadow-md',
      iconClass: 'text-on-danger',
      unselectedBox: 'bg-danger-bg border-danger text-danger-text hover:opacity-90',
      selectedBadge: 'bg-surface text-text-primary font-extrabold border-border',
      unselectedBadge: 'bg-card border-danger text-danger-text font-bold',
    },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {statusChips.map((st) => {
            const isSelected = statusFilter === st.id;
            const Icon = st.icon;
            const showCount = statusFilter === 'All' || isSelected;
            return (
              <button
                key={st.id}
                type="button"
                aria-pressed={isSelected}
                data-testid={`admin_communication-status-filter-${st.id.toLowerCase()}`}
                onClick={() => setStatusFilter(st.id)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer ${
                  isSelected ? st.selectedBox : st.unselectedBox
                }`}
              >
                <Icon size={14} className={isSelected ? st.iconClass : 'opacity-90'} aria-hidden="true" />
                <span>{st.label}</span>
                {showCount && (
                  <span className={`inline-flex items-center justify-center min-w-6 px-1.5 py-0.5 rounded-lg text-xs font-mono border ${isSelected ? st.selectedBadge : st.unselectedBadge}`}>
                    {st.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            data-testid="admin_communication-whatsapp-filter-reset"
            onClick={clearAllFilters}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2.5 py-1 text-xs text-danger-text hover:bg-danger-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>{t('WHATSAPP_RESET_FILTERS')}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 items-end">
        <div className="flex flex-col">
          <label htmlFor="admin-communication-wa-type-filter" className="block uppercase tracking-wider text-xs mb-1 font-semibold text-text-secondary">
            {t('WHATSAPP_FILTER_TYPE')}
          </label>
          <select
            id="admin-communication-wa-type-filter"
            data-testid="admin_communication-page-control-009"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-border bg-input py-2 px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="All">{t('WHATSAPP_TYPE_ALL')}</option>
            <option value="welcome">{t('WHATSAPP_TYPE_WELCOME')}</option>
            <option value="fee_reminder">{t('WHATSAPP_TYPE_FEE_REMINDER')}</option>
            <option value="receipt">{t('WHATSAPP_TYPE_RECEIPT')}</option>
            <option value="notice">{t('WHATSAPP_TYPE_NOTICE')}</option>
            <option value="renewal">{t('WHATSAPP_TYPE_RENEWAL')}</option>
          </select>
        </div>

        <div className="flex flex-col">
          <label htmlFor="admin-communication-wa-status-filter" className="block uppercase tracking-wider text-xs mb-1 font-semibold text-text-secondary">
            {t('WHATSAPP_FILTER_STATUS')}
          </label>
          <select
            id="admin-communication-wa-status-filter"
            data-testid="admin_communication-page-control-010"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-border bg-input py-2 px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="All">{t('WHATSAPP_FILTER_ALL_STATUSES')}</option>
            <option value="Pending">{t('WHATSAPP_STATUS_PENDING')}</option>
            <option value="Sent">{t('WHATSAPP_STATUS_SENT')}</option>
            <option value="Delivered">{t('WHATSAPP_STATUS_DELIVERED')}</option>
            <option value="Read">{t('WHATSAPP_STATUS_READ')}</option>
            <option value="Failed">{t('WHATSAPP_STATUS_FAILED')}</option>
          </select>
        </div>

        <div className="flex flex-col">
          <label htmlFor="admin-communication-wa-dispatch-mode" className="block uppercase tracking-wider text-xs mb-1 font-semibold text-text-secondary">
            {t('WHATSAPP_FILTER_DISPATCH_MODE')}
          </label>
          <select
            id="admin-communication-wa-dispatch-mode"
            data-testid="admin_communication-whatsapp-dispatch-mode"
            value={dispatchModeFilter}
            onChange={(e) => setDispatchModeFilter(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-border bg-input py-2 px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="All">{t('WHATSAPP_DISPATCH_MODE_ALL')}</option>
            <option value="auto_api_single">{t('WHATSAPP_DISPATCH_MODE_AUTO_API')}</option>
            <option value="manual_free_web">{t('WHATSAPP_DISPATCH_MODE_MANUAL_WEB')}</option>
          </select>
        </div>

        <div className="flex flex-col">
          <label htmlFor="admin-communication-wa-date-from" className="block uppercase tracking-wider text-xs mb-1 font-semibold text-text-secondary">
            {t('WHATSAPP_FILTER_FROM')}
          </label>
          <input
            id="admin-communication-wa-date-from"
            data-testid="admin_communication-whatsapp-date-from"
            type="date"
            className="min-h-11 w-full rounded-xl border border-border bg-input py-2 px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>

        <div className="flex flex-col">
          <label htmlFor="admin-communication-wa-date-to" className="block uppercase tracking-wider text-xs mb-1 font-semibold text-text-secondary">
            {t('WHATSAPP_FILTER_TO')}
          </label>
          <input
            id="admin-communication-wa-date-to"
            data-testid="admin_communication-whatsapp-date-to"
            type="date"
            className="min-h-11 w-full rounded-xl border border-border bg-input py-2 px-3 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>

        <div className="flex flex-col">
          <label htmlFor="admin-communication-wa-log-search" className="block uppercase tracking-wider text-xs mb-1 font-semibold text-text-secondary">
            {t('WHATSAPP_FILTER_SEARCH')}
          </label>
          <div className="relative">
            <Search size={14} aria-hidden="true" className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              maxLength={120}
              id="admin-communication-wa-log-search"
              data-testid="admin_communication-whatsapp-search"
              className="min-h-11 w-full rounded-xl border border-border bg-input ps-8 pe-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              placeholder={t('WHATSAPP_FILTER_SEARCH_PLACEHOLDER')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
export default AdminCommunicationWhatsappLogsFilterBar;
