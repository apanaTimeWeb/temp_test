'use client';

import type { AdminBranchItem } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminBranchConstants';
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
}

export function AdminCommunicationNoticesBranchBar({
  search,
  onSearchChange,
}: AdminCommunicationNoticesBranchBarProps) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      {/* Search Input Bar (Branch filtering is governed solely via the global Admin Shell Header) */}
      <div className="relative flex-1 min-w-[260px] max-w-lg">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
        <input maxLength={100}
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search notices by title, message, target branch, author..."
          aria-label="Search notices"
          className="min-h-11 w-full pl-9 pr-11 py-2 text-sm rounded-xl border border-border-input bg-input text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-card"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-0 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-xs text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-xl cursor-pointer"
            aria-label="Clear notice search"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

export default AdminCommunicationNoticesBranchBar;
