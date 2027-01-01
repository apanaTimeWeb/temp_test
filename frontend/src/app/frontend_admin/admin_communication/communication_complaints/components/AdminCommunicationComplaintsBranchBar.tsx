'use client';

import { ADMIN_COMMUNICATION_COMPLAINT_STATUS } from '@/app/frontend_admin/admin_communication/communication_complaints/constants/admin_communication_complaints.constants';
import type { CStatus, Complaint } from '@/app/frontend_admin/admin_communication/communication_complaints/types/AdminCommunicationComplaintsComponentTypes';
import type { AdminBranchItem } from '@/app/frontend_admin/lib/adminBranchContext';
import { AlertCircle, CheckCircle2, FileSpreadsheet, MessageSquare, Printer, RefreshCw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

interface AdminCommunicationComplaintsBranchBarProps {
  branches?: readonly AdminBranchItem[];
  selectedBranchId?: string;
  selectedBranch?: AdminBranchItem | null;
  setSelectedBranchId?: (id: string) => void;
  isAllBranches: boolean;
  complaints: Complaint[];
  tab: CStatus | 'All';
  setTab: (tab: CStatus | 'All') => void;
  tabs: (CStatus | 'All')[];
  search: string;
  onSearchChange: (val: string) => void;
  priorityFilter?: 'all' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  onPriorityFilterChange?: (val: 'all' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT') => void;
  hqEscalatedOnly?: boolean;
  onHqEscalatedOnlyChange?: (val: boolean) => void;
  onExportCsv?: () => void;
  onExportExcel?: () => void;
  onPrint?: () => void;
}

export function AdminCommunicationComplaintsBranchBar({
  selectedBranch,
  isAllBranches,
  complaints,
  tab,
  setTab,
  tabs,
  search,
  onSearchChange,
  priorityFilter = 'all',
  onPriorityFilterChange,
  hqEscalatedOnly = false,
  onHqEscalatedOnlyChange,
  onExportCsv,
  onExportExcel,
  onPrint,
}: AdminCommunicationComplaintsBranchBarProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  const branchFilteredComplaints = useMemo(() => {
    if (isAllBranches || !selectedBranch) return complaints;
    const target = selectedBranch.name.trim().toLowerCase();
    return complaints.filter((c) => c.branchName?.trim().toLowerCase() === target);
  }, [isAllBranches, selectedBranch, complaints]);

  const statusCounts = useMemo(() => ({
    All: branchFilteredComplaints.length,
    Open: branchFilteredComplaints.filter((c) => c.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN).length,
    InProgress: branchFilteredComplaints.filter((c) => c.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS).length,
    Resolved: branchFilteredComplaints.filter((c) => c.status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED).length,
  }), [branchFilteredComplaints]);

  return (
    <div className="space-y-3 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="gap-1.5 rounded-xl border border-border bg-card p-1.5 inline-flex flex-wrap shadow-card">
          {tabs.map((status) => {
            const isSelected = tab === status;
            let label = t('FILTER_ALL');
            let count = statusCounts.All;
            let Icon = MessageSquare;
            let badgeColor = 'bg-surface-highlight text-text-secondary';

            if (status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.OPEN) {
              label = t('COMPLAINT_STATUS_OPEN');
              count = statusCounts.Open;
              Icon = AlertCircle;
              badgeColor = 'bg-danger-bg text-danger-text';
            } else if (status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.IN_PROGRESS) {
              label = t('COMPLAINT_STATUS_IN_PROGRESS');
              count = statusCounts.InProgress;
              Icon = RefreshCw;
              badgeColor = 'bg-warning-bg text-warning-text';
            } else if (status === ADMIN_COMMUNICATION_COMPLAINT_STATUS.RESOLVED) {
              label = t('COMPLAINT_STATUS_RESOLVED');
              count = statusCounts.Resolved;
              Icon = CheckCircle2;
              badgeColor = 'bg-success-bg text-success-text';
            }

            return (
              <button
                type="button"
                data-testid={`admin_communication-complaints-tab-${String(status).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                key={status}
                onClick={() => setTab(status)}
                aria-pressed={isSelected}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
                  isSelected ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <Icon size={13} className={isSelected ? 'text-on-primary' : 'text-text-secondary'} aria-hidden="true" />
                <span>{label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${isSelected ? 'bg-card text-primary-text' : badgeColor}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-60 max-w-sm flex-1">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input id="adm-communication-complaints-branch-bar-search" name="adm-communication-complaints-branch-bar-search"
              maxLength={100}
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('COMPLAINT_SEARCH_PLACEHOLDER')}
              aria-label={t('COMPLAINT_SEARCH_ARIA')}
              className="w-full ps-9 pe-11 py-2 text-xs rounded-xl border border-border bg-input text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring min-h-11"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute end-0 top-1/2 -translate-y-1/2 inline-flex min-h-11 min-w-11 items-center justify-center text-xs text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-xl"
                aria-label={t('COMPLAINT_SEARCH_CLEAR_ARIA')}
              >
                ✕
              </button>
            )}
          </div>

          {onPriorityFilterChange && (
            <select id="adm-communication-complaints-branch-bar-priority-filter" name="adm-communication-complaints-branch-bar-priority-filter" aria-label={t('COMPLAINT_PRIORITY_FILTER_ARIA')} value={priorityFilter} onChange={(e) => onPriorityFilterChange(e.target.value as 'all' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT')} className="min-h-11 rounded-xl border border-border bg-input px-3 text-xs font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              <option value="all">{t('COMPLAINT_PRIORITY_ALL')}</option>
              <option value="URGENT">{t('COMPLAINT_PRIORITY_URGENT')}</option>
              <option value="HIGH">{t('PRIORITY_HIGH')}</option>
              <option value="MEDIUM">{t('PRIORITY_MEDIUM')}</option>
              <option value="LOW">{t('COMPLAINT_PRIORITY_LOW')}</option>
            </select>
          )}
          {onHqEscalatedOnlyChange && (
            <button type="button" aria-pressed={hqEscalatedOnly} onClick={() => onHqEscalatedOnlyChange(!hqEscalatedOnly)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${hqEscalatedOnly ? 'border-danger bg-danger-bg text-danger-text' : 'border-border bg-card text-text-secondary hover:bg-surface-hover'}`}>
              {t('COMPLAINT_HQ_ESCALATED_BADGE')}
            </button>
          )}
          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
              title={t('COMPLAINT_PRINT_TITLE')}
            >
              <Printer size={14} className="text-text-secondary" aria-hidden="true" />
              <span>{t('COMPLAINT_PRINT_LABEL')}</span>
            </button>
          )}
          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
              title={t('COMPLAINT_EXPORT_CSV_TITLE')}
            >
              <FileSpreadsheet size={14} className="text-success-text" aria-hidden="true" />
              <span>{t('COMPLAINT_EXPORT_CSV_SHORT')}</span>
            </button>
          )}
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
              title={t('COMPLAINT_EXPORT_EXCEL_TITLE')}
            >
              <FileSpreadsheet size={14} className="text-info-text" aria-hidden="true" />
              <span>{t('COMPLAINT_EXPORT_EXCEL_SHORT')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminCommunicationComplaintsBranchBar;
