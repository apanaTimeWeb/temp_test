'use client';

import '@/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_styles/ManagerMembersDirectoryStyles.css';
import { MessageCircle, X } from 'lucide-react';

interface ManagerMembersDirectoryBulkToolbarProps {
  selectedCount: number;
  totalFilteredCount: number;
  onClearSelection: () => void;
  onSelectAllFiltered: () => void;
  onOpenBulkWhatsApp: () => void;
}

export function ManagerMembersDirectoryBulkToolbar({
  selectedCount,
  totalFilteredCount,
  onClearSelection,
  onSelectAllFiltered,
  onOpenBulkWhatsApp,
}: ManagerMembersDirectoryBulkToolbarProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 w-auto min-w-[280px] sm:min-w-[340px] max-w-[95vw] px-4 py-3 md-surface-panel border border-primary shadow-2xl rounded-2xl flex items-center justify-between gap-4 motion-safe:transition-all motion-safe:duration-base"
      role="region"
      aria-label="Bulk actions toolbar"
    >
      <div className="flex items-center gap-2">
        <span className="w-6 h-6 rounded-full bg-primary text-on-primary text-xs font-bold flex items-center justify-center shrink-0">
          {selectedCount}
        </span>
        <span className="text-xs font-bold text-primary-text">
          {selectedCount} Selected
        </span>

        <button
          type="button"
          onClick={onSelectAllFiltered}
          className="text-xs text-primary-text hover:opacity-80 hover:underline font-medium ml-1 hidden sm:inline cursor-pointer"
        >
          Select All ({totalFilteredCount})
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenBulkWhatsApp}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-sm motion-safe:transition-colors cursor-pointer"
        >
          <MessageCircle size={13} />
          <span>Launch WhatsApp Queue ({selectedCount})</span>
        </button>

        <button
          type="button"
          onClick={onClearSelection}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-colors cursor-pointer"
          title="Clear Selection"
          aria-label="Clear selection"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

