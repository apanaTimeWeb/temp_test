'use client';
import { MANAGER_CRM_STATUS_OPTIONS } from '@/app/frontend_manager/manager_members/members_enquiries/constants/ManagerMembersEnquiriesConstants';
import type { ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { Download,Filter,MessageSquare,Search,Users,X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerMembersEnquiriesToolbarProps {
  search: string;
  setSearch: (val: string) => void;
  statusFilter: 'All' | ManagerMembersEnquiriesEnquiryStatus;
  setStatusFilter: (val: 'All' | ManagerMembersEnquiriesEnquiryStatus) => void;
  statusLabels: Record<string, string>;
  filteredCount: number;
  horizonLabel: string;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportCsv: () => void;
  onOpenBulkWhatsApp?: () => void;
}

export function ManagerMembersEnquiriesToolbar({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  statusLabels,
  filteredCount,
  horizonLabel,
  hasActiveFilters,
  onResetFilters,
  onExportCsv,
  onOpenBulkWhatsApp,
}: ManagerMembersEnquiriesToolbarProps) {
  const tManagerUi = useTranslations('manager.manager_enquiries.ui');

  return (
    <div className="menq-surface-card flex flex-col md:flex-row md:items-center justify-between gap-3.5 p-3.5 sm:p-4 rounded-2xl border backdrop-blur-md shadow-lg shadow-black/30 w-full max-w-full min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0 w-full">
        {/* Search Input */}
        <div className="relative flex-1 min-w-0 w-full">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none z-10" />
          <input id="membersenquiriestoolbar_input_1_1" name="input_1_1" maxLength={100}
            type="text"
            className="menq-dark-input w-full !pl-10 !pr-11 py-2 border rounded-xl text-sm text-primary-text placeholder:text-text-secondary outline-none focus:border-primary focus:ring-1 focus:ring-focus-ring motion-safe:transition-all"
            placeholder={tManagerUi('search_by_name_or_phone')}
            aria-label={tManagerUi('search_by_name_or_phone')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:text-danger motion-safe:transition-colors cursor-pointer"
              title="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Status Dropdown Filter & Showing Count */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
            <Filter size={14} className="text-primary-text shrink-0" />
            <select id="membersenquiriestoolbar_select_2_2" name="select_2_2"
              className="menq-dark-select w-full sm:w-auto min-h-10 py-1.5 px-3 border rounded-xl text-xs font-semibold text-primary-text outline-none focus:border-primary focus:ring-1 focus:ring-focus-ring motion-safe:transition-all cursor-pointer"
              aria-label={tManagerUi('status')}
              value={statusFilter}
              onChange={(event) => {
                const nextStatus = event.currentTarget.value;
                if (
                  nextStatus === 'All' ||
                  MANAGER_CRM_STATUS_OPTIONS.includes(nextStatus as (typeof MANAGER_CRM_STATUS_OPTIONS)[number])
                ) {
                  setStatusFilter(nextStatus as 'All' | ManagerMembersEnquiriesEnquiryStatus);
                }
              }}
            >
              <option value="All" className="menq-dark-option text-primary-text">{tManagerUi('all_statuses')}</option>
              {MANAGER_CRM_STATUS_OPTIONS.map((status) => (
                <option key={status} value={status} className="menq-dark-option text-primary-text">
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-bold text-primary-text hover:opacity-80 hover:underline px-2 py-1 motion-safe:transition-colors shrink-0 cursor-pointer"
            >
              Reset Filters
            </button>
          )}

          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-text px-2.5 py-1.5 rounded-lg bg-primary-subtle border border-primary shrink-0 whitespace-nowrap">
            <Users size={12} className="text-primary-text" />
            Showing {filteredCount} leads ({horizonLabel})
          </span>
        </div>
      </div>

      {/* Action Buttons: Bulk WhatsApp & Export CSV */}
      <div className="flex items-center gap-2 w-full md:w-auto">
        {onOpenBulkWhatsApp && (
          <button
            type="button"
            onClick={onOpenBulkWhatsApp}
            disabled={filteredCount === 0}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-success bg-success-bg text-xs font-bold text-success hover:text-on-primary hover:bg-success hover:border-success motion-safe:transition-all shadow-sm shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed w-full sm:w-auto"
            title="Send Bulk WhatsApp to Filtered Enquiries"
          >
            <MessageSquare size={14} />
            <span>Bulk WhatsApp ({filteredCount})</span>
          </button>
        )}
        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-primary bg-primary-subtle text-xs font-bold text-primary-text hover:text-on-primary hover:bg-primary hover:border-primary motion-safe:transition-all shadow-sm shrink-0 cursor-pointer w-full md:w-auto"
          title="Export CRM Enquiries as CSV"
        >
          <Download size={14} />
          <span>Export CSV</span>
        </button>
      </div>
    </div>
  );
}
