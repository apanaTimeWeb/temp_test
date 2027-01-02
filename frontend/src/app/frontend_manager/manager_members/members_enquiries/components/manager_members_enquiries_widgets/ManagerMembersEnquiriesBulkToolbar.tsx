'use client';

import type { ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { CheckSquare,Flame,MessageCircle,Trash2,UserCheck,UserPlus,Users,X } from 'lucide-react';

export interface ManagerMembersEnquiriesBulkToolbarProps {
  selectedCount: number;
  totalFilteredCount: number;
  onSelectAllFiltered: () => void;
  onSelectByStatus: (status: ManagerMembersEnquiriesEnquiryStatus) => void;
  onClearSelection: () => void;
  onOpenBulkWhatsApp: () => void;
  onBulkDelete?: () => void;
  visitedCount: number;
  newCount: number;
  interestedCount: number;
}

export function ManagerMembersEnquiriesBulkToolbar({
  selectedCount,
  totalFilteredCount,
  onSelectAllFiltered,
  onSelectByStatus,
  onClearSelection,
  onOpenBulkWhatsApp,
  onBulkDelete,
  visitedCount,
  newCount,
  interestedCount,
}: ManagerMembersEnquiriesBulkToolbarProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      aria-label="Bulk Lead Actions Toolbar"
      className="menq-bulk-bar p-3.5 sm:p-4 rounded-2xl border border-success shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-3 motion-safe:animate-in fade-in slide-in-from-top-2 motion-safe:duration-200"
    >
      {/* Left: Selection Counter & Quick Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-success-bg text-success-text border border-success text-xs font-bold">
          <CheckSquare size={14} className="text-success-text" aria-hidden="true" />
          <span>{selectedCount} Leads Selected</span>
        </div>

        <span className="text-text-secondary text-xs hidden sm:inline">•</span>

        {/* Quick selection chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={onSelectAllFiltered}
            className="menq-chip-btn px-2.5 py-1 rounded-lg border border-primary hover:bg-primary-subtle text-primary-text font-medium motion-safe:transition-colors cursor-pointer"
            title="Select all current filtered leads"
          >
            <span className="flex items-center gap-1.5">
              <Users size={12} className="text-primary-text" />
              All Filtered ({totalFilteredCount})
            </span>
          </button>

          {visitedCount > 0 && (
            <button
              type="button"
              onClick={() => onSelectByStatus('Visited')}
              className="menq-chip-btn px-2.5 py-1 rounded-lg border border-info hover:bg-info-bg text-primary-text font-medium motion-safe:transition-colors cursor-pointer"
              title="Select all leads who visited"
            >
              <span className="flex items-center gap-1.5">
                <UserCheck size={12} className="text-info" />
                Visited ({visitedCount})
              </span>
            </button>
          )}

          {newCount > 0 && (
            <button
              type="button"
              onClick={() => onSelectByStatus('New')}
              className="menq-chip-btn px-2.5 py-1 rounded-lg border border-info hover:bg-info-bg text-primary-text font-medium motion-safe:transition-colors cursor-pointer"
              title="Select all new leads"
            >
              <span className="flex items-center gap-1.5">
                <UserPlus size={12} className="text-info" />
                New ({newCount})
              </span>
            </button>
          )}

          {interestedCount > 0 && (
            <button
              type="button"
              onClick={() => onSelectByStatus('Interested')}
              className="menq-chip-btn px-2.5 py-1 rounded-lg border border-primary hover:bg-primary-subtle text-text-primary font-medium motion-safe:transition-colors cursor-pointer"
              title="Select all interested leads"
            >
              <span className="flex items-center gap-1.5">
                <Flame size={12} className="text-primary-text" aria-hidden="true" />
                Interested ({interestedCount})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onClearSelection}
            className="inline-flex items-center gap-1 text-xs text-danger-text hover:opacity-80 hover:underline px-2 py-1 motion-safe:transition-colors cursor-pointer"
          >
            <X size={12} />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Right: Primary Action Buttons */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {onBulkDelete && (
          <button
            type="button"
            onClick={onBulkDelete}
            className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-danger hover:opacity-90 text-on-danger text-xs font-bold shadow-md motion-safe:transition-all hover:scale-[1.02] cursor-pointer"
            title="Delete selected leads"
          >
            <Trash2 size={15} />
            <span>Delete Selected ({selectedCount})</span>
          </button>
        )}
        <button
          type="button"
          onClick={onOpenBulkWhatsApp}
          className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-success hover:opacity-90 text-on-success text-xs font-extrabold shadow-md motion-safe:transition-all hover:scale-[1.02] cursor-pointer"
        >
          <MessageCircle size={16} />
          <span>Launch WhatsApp Queue ({selectedCount})</span>
        </button>
      </div>
    </div>
  );
}
