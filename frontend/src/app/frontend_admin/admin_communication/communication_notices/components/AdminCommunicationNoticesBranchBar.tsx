'use client';

import type { AdminBranchItem } from '@/app/frontend_admin/lib/adminBranchContext';
import { Search } from 'lucide-react';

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
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      {/* Search Input Bar (Branch filtering is governed solely via the global Admin Shell Header) */}
      <div className="relative flex-1 min-w-64 max-w-lg">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <input maxLength={100}
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search notices by title, message, target branch, author..."
          aria-label="Search notices"
          className="min-h-11 w-full pl-9 pr-11 py-2 text-sm rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus shadow-card"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-xs text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-xl cursor-pointer"
            aria-label="Clear notice search"
          >
            ✕
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {onStatusFilterChange && (
          <select aria-label="Filter notices by status" value={statusFilter} onChange={(e) => onStatusFilterChange(e.target.value as 'all' | 'Active' | 'Expired')} className="min-h-11 rounded-xl border border-border bg-input px-3 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Expired">Expired</option>
          </select>
        )}
        {onPriorityFilterChange && (
          <select aria-label="Filter notices by priority" value={priorityFilter} onChange={(e) => onPriorityFilterChange(e.target.value as 'all' | 'STANDARD' | 'URGENT' | 'EMERGENCY')} className="min-h-11 rounded-xl border border-border bg-input px-3 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
            <option value="all">All Priorities</option>
            <option value="STANDARD">Standard</option>
            <option value="URGENT">Urgent</option>
            <option value="EMERGENCY">Emergency</option>
          </select>
        )}
      </div>
    </div>
  );
}

export default AdminCommunicationNoticesBranchBar;
