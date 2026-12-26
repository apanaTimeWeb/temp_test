'use client';
// RESPONSIBILITY: Accessible sortable, paginated maintenance table with sticky header and mobile card-stack.
import ManagerAssetsMaintenanceEmptyState from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceEmptyState';
import { ManagerAssetsMaintenanceTablePagination } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTablePagination';
import { ManagerAssetsMaintenanceTableRow } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTableRow';
import type {
  MaintenanceLogItem,
  MaintenancePriority,
  MaintenanceSortField,
  MaintenanceType,
} from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { displayValue } from '@/lib/display_value';
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Clock, Eye, Trash2, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

export type { MaintenanceLogItem, MaintenancePriority, MaintenanceSortField, MaintenanceType };

interface Props {
  paginated: MaintenanceLogItem[];
  totalRows: number;
  filteredCount: number;
  searchQuery: string;
  sortField: MaintenanceSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: MaintenanceSortField) => void;
  formatCurrency: (val: number) => string;
  onUpdateStatus: (id: number, currentStatus: string) => void;
  onViewDetails?: (log: MaintenanceLogItem) => void;
  onDeleteLog?: (id: number) => void;
  page: number;
  pageSize: number;
  pageCount: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
}

export function ManagerAssetsMaintenanceTable({
  paginated, totalRows, filteredCount, searchQuery, sortField, sortDirection, onToggleSort,
  formatCurrency, onUpdateStatus, onViewDetails, onDeleteLog, page, pageSize, pageCount, onPageChange, onPageSizeChange,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const effectivePage = Math.min(page, Math.max(0, pageCount - 1));
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);
  const statusLabels = { pending: tUi('pending'), inProgress: tUi('in_progress'), completed: tUi('completed') };

  const renderSortTh = (field: MaintenanceSortField, label: string, align: 'left' | 'right' = 'left') => {
    const isActive = sortField === field;
    const nextDir = isActive && sortDirection === 'asc' ? tUi('sort_descending') : tUi('sort_ascending');
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`py-3 px-4 ${align === 'right' ? 'text-right' : 'text-left'}`}>
        <button type="button" onClick={() => onToggleSort(field)} aria-pressed={isActive} aria-label={tUi('sort_by_aria', { label, direction: nextDir })} className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1 cursor-pointer ${align === 'right' ? 'ml-auto' : ''}`}>
          <span>{label}</span>
          {isActive ? (sortDirection === 'asc' ? <ArrowUp size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" /> : <ArrowDown size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />) : <ArrowUpDown size={18} strokeWidth={2} className="text-text-secondary opacity-50 group-hover:opacity-100 shrink-0" aria-hidden="true" />}
        </button>
      </th>
    );
  };

  if (filteredCount === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 shadow-card">
        <ManagerAssetsMaintenanceEmptyState title={searchQuery ? tUi('no_matching_records') : tUi('no_maintenance_records_found')} />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="md:hidden p-3 space-y-3">
        {paginated.map((l) => (
          <article key={l.backendId ?? String(l.id)} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-text-primary break-words">{displayValue(l.assetName)}</p>
                <p className="text-xs text-text-secondary break-words">{displayValue(l.issue)}</p>
              </div>
              <span className="font-mono font-bold text-sm text-success-text shrink-0">{formatCurrency(l.cost)}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <span>{displayValue(l.vendor)}</span>
              <span className="font-mono">{displayValue(l.reportedDate)} → {displayValue(l.scheduledDate)}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${l.status === 'pending' ? 'bg-warning-bg text-warning-text border-warning' : l.status === 'in-progress' ? 'bg-info-bg text-info-text border-info' : 'bg-success-bg text-success-text border-success'}`}>
                {l.status === 'pending' ? <Clock size={14} strokeWidth={2} aria-hidden="true" /> : l.status === 'in-progress' ? <Wrench size={14} strokeWidth={2} aria-hidden="true" /> : <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />}
                <span>{l.status === 'pending' ? statusLabels.pending : l.status === 'in-progress' ? statusLabels.inProgress : statusLabels.completed}</span>
              </span>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {onViewDetails && <button type="button" onClick={() => onViewDetails(l)} aria-label={tUi('view_details_aria', { assetName: l.assetName })} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-info-text"><Eye size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('view_action')}</span></button>}
                {l.status !== 'completed' && <button type="button" onClick={() => onUpdateStatus(l.id, l.status)} className={`inline-flex min-h-11 items-center gap-1 rounded-lg border px-3 text-xs font-semibold ${l.status === 'pending' ? 'border-warning bg-warning-bg text-warning-text' : 'border-success bg-success-bg text-success-text'}`}>{l.status === 'pending' ? <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('start_work_action')}</span></> : <><CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('complete_action')}</span></>}</button>}
                {onDeleteLog && l.status !== 'completed' && <button type="button" onClick={() => onDeleteLog(l.id)} aria-label={tUi('delete_record_aria', { assetName: l.assetName })} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-danger bg-danger-bg text-danger-text"><Trash2 size={18} strokeWidth={2} aria-hidden="true" /></button>}
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden md:block w-full overflow-x-auto max-h-[28rem] overflow-y-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-surface-highlight whitespace-nowrap">
            <tr className="border-b border-border text-xs uppercase text-text-secondary font-semibold">
              {renderSortTh('assetName', tUi('asset'))}
              {renderSortTh('issue', tUi('issue'))}
              {renderSortTh('reportedDate', tUi('reported'))}
              {renderSortTh('scheduledDate', tUi('scheduled'))}
              {renderSortTh('vendor', tUi('vendor'))}
              {renderSortTh('cost', tUi('cost_inr'), 'right')}
              {renderSortTh('status', tUi('status'))}
              <th scope="col" className="text-right py-3 px-4">{tUi('action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginated.map((l) => (
              <ManagerAssetsMaintenanceTableRow key={l.backendId ?? String(l.id)} logItem={l} formatCurrency={formatCurrency} onUpdateStatus={onUpdateStatus} onViewDetails={onViewDetails} onDeleteLog={onDeleteLog} statusLabels={statusLabels} />
            ))}
          </tbody>
        </table>
      </div>

      <ManagerAssetsMaintenanceTablePagination totalRows={totalRows} startItem={startItem} endItem={endItem} effectivePage={effectivePage} pageCount={pageCount} pageSize={pageSize} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />
    </div>
  );
}

export default ManagerAssetsMaintenanceTable;
