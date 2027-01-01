'use client';

import type { AdminBranchItem } from '@/app/frontend_admin/lib/adminBranchContext';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationNoticesBranchBarProps {
  branches?: readonly AdminBranchItem[];
  selectedBranchId?: string;
  selectedBranch?: AdminBranchItem | null | undefined;
  setSelectedBranchId?: (id: string) => void;
  isAllBranches?: boolean;
  totalNotices?: number;
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter?: 'all' | 'Active' | 'Expired';
  onStatusFilterChange?: (val: 'all' | 'Active' | 'Expired') => void;
  priorityFilter?: 'all' | 'STANDARD' | 'URGENT' | 'EMERGENCY';
  onPriorityFilterChange?: (val: 'all' | 'STANDARD' | 'URGENT' | 'EMERGENCY') => void;
}

export function AdminCommunicationNoticesBranchBar({
  search,
  onSearchChange,
  statusFilter = 'all',
  onStatusFilterChange,
  priorityFilter = 'all',
  onPriorityFilterChange,
}: AdminCommunicationNoticesBranchBarProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      {/* Search Input Bar (Branch filtering is governed solely via the global Admin Shell Header) */}
      <div className="relative flex-1 min-w-64 max-w-lg">
        <Search size={16} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <input id="adm-communication-notices-branch-bar-search" name="adm-communication-notices-branch-bar-search" maxLength={100}
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('NOTICE_SEARCH_PLACEHOLDER')}
          aria-label={t('NOTICE_SEARCH_ARIA')}
          className="min-h-11 w-full ps-9 pe-11 py-2 text-sm rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute end-0 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-xs text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-xl cursor-pointer"
            aria-label={t('NOTICE_SEARCH_CLEAR_ARIA')}
          >
            ✕
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {onStatusFilterChange && (
          <select id="adm-communication-notices-branch-bar-status-filter" name="adm-communication-notices-branch-bar-status-filter" aria-label={t('NOTICE_STATUS_FILTER_ARIA')} value={statusFilter} onChange={(e) => onStatusFilterChange(e.target.value as 'all' | 'Active' | 'Expired')} className="min-h-11 rounded-xl border border-border bg-input px-3 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <option value="all">{t('NOTICE_ALL_STATUSES')}</option>
            <option value="Active">{t('NOTICE_STATUS_ACTIVE')}</option>
            <option value="Expired">{t('NOTICE_STATUS_EXPIRED')}</option>
          </select>
        )}
        {onPriorityFilterChange && (
          <select id="adm-communication-notices-branch-bar-priority-filter" name="adm-communication-notices-branch-bar-priority-filter" aria-label={t('NOTICE_PRIORITY_FILTER_ARIA')} value={priorityFilter} onChange={(e) => onPriorityFilterChange(e.target.value as 'all' | 'STANDARD' | 'URGENT' | 'EMERGENCY')} className="min-h-11 rounded-xl border border-border bg-input px-3 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <option value="all">{t('NOTICE_ALL_PRIORITIES')}</option>
            <option value="STANDARD">{t('NOTICE_PRIORITY_STANDARD')}</option>
            <option value="URGENT">{t('NOTICE_PRIORITY_URGENT')}</option>
            <option value="EMERGENCY">{t('NOTICE_PRIORITY_EMERGENCY')}</option>
          </select>
        )}
      </div>
    </div>
  );
}

export default AdminCommunicationNoticesBranchBar;
