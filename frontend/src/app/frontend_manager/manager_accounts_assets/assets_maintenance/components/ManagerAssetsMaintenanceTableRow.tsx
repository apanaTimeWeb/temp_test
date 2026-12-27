'use client';
// RESPONSIBILITY: Accessible table row renderer for a single asset maintenance log item.
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { displayValue } from '@/lib/display_value';
import { AlertTriangle, Building2, Calendar, CheckCircle2, Clock, Eye, Trash2, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  logItem: MaintenanceLogItem;
  formatCurrency: (val: number) => string;
  onUpdateStatus: (id: number, currentStatus: string) => void;
  onViewDetails?: (log: MaintenanceLogItem) => void;
  onDeleteLog?: (id: number) => void;
  statusLabels: { pending: string; inProgress: string; completed: string };
}

export function ManagerAssetsMaintenanceTableRow({
  logItem: l, formatCurrency, onUpdateStatus, onViewDetails, onDeleteLog, statusLabels,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const priorityClass =
    l.priority === 'emergency' ? 'bg-danger-bg text-danger-text border-danger'
      : l.priority === 'urgent' ? 'bg-warning-bg text-warning-text border-warning'
        : 'bg-success-bg text-success-text border-success';

  return (
    <tr className="hover:bg-surface-hover h-14">
      <td className="py-3 px-4">
        <div className="flex flex-col">
          <span className="font-semibold text-text-primary text-xs">{displayValue(l.assetName)}</span>
          {l.priority && (
            <span className={`inline-flex items-center gap-1 w-fit mt-1 px-1.5 py-0.5 rounded text-xs font-semibold uppercase border ${priorityClass}`}>
              {l.priority === 'emergency' ? <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" /> : <Clock size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{tUi(`priority_${l.priority}`)}</span>
            </span>
          )}
        </div>
      </td>

      <td className="py-3 px-4 max-w-[220px]">
        <div className="flex flex-col">
          <span className="text-xs text-text-primary font-medium line-clamp-1" title={l.issue}>{displayValue(l.issue)}</span>
          {l.type && <span className="text-xs text-text-secondary capitalize mt-0.5">{tUi(`type_${l.type}`)}</span>}
        </div>
      </td>

      <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">
        <div className="flex items-center gap-1.5"><Calendar size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" /><span>{displayValue(l.reportedDate)}</span></div>
      </td>

      <td className="py-3 px-4 text-xs text-text-secondary whitespace-nowrap">
        <div className="flex items-center gap-1.5"><Clock size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" /><span>{displayValue(l.scheduledDate)}</span></div>
      </td>

      <td className="py-3 px-4 text-xs text-text-secondary">
        <div className="flex items-center gap-1.5"><Building2 size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" /><span className="truncate max-w-[120px]" title={l.vendor}>{displayValue(l.vendor)}</span></div>
      </td>

      <td className="py-3 px-4 text-right font-semibold text-xs whitespace-nowrap">
        <span className="text-success-text font-mono font-bold">{formatCurrency(l.cost)}</span>
        {l.cost > 0 && <span className="text-xs text-success-text font-medium block">{tUi('auto_expense_badge')}</span>}
      </td>

      <td className="py-3 px-4 whitespace-nowrap">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${l.status === 'pending' ? 'bg-warning-bg text-warning-text border-warning' : l.status === 'in-progress' ? 'bg-info-bg text-info-text border-info' : 'bg-success-bg text-success-text border-success'}`}>
          {l.status === 'pending' ? <><Clock size={18} strokeWidth={2} aria-hidden="true" /><span>{statusLabels.pending}</span></> : l.status === 'in-progress' ? <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{statusLabels.inProgress}</span></> : <><CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /><span>{statusLabels.completed}</span></>}
        </span>
      </td>

      <td className="py-3 px-4 text-right whitespace-nowrap">
        <div className="inline-flex items-center justify-end gap-1.5">
          {onViewDetails && (
            <button type="button" onClick={() => onViewDetails(l)} aria-label={tUi('view_details_aria', { assetName: l.assetName })} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-info-text hover:bg-info-bg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
              <Eye size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
          {l.status !== 'completed' && (
            <button
              type="button"
              onClick={() => onUpdateStatus(l.id, l.status)}
              className={`inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${l.status === 'pending' ? 'border-warning bg-warning-bg text-warning-text' : 'border-success bg-success-bg text-success-text'}`}
            >
              {l.status === 'pending' ? <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('start_work_action')}</span></> : <><CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('complete_action')}</span></>}
            </button>
          )}
          {onDeleteLog && (
            <button
              type="button"
              disabled={l.status === 'completed' || Boolean(l.expenseId)}
              title={l.status === 'completed' || l.expenseId ? tUi('delete_completed_disabled') : undefined}
              onClick={() => onDeleteLog(l.id)}
              aria-label={tUi('delete_record_aria', { assetName: l.assetName })}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-danger-text hover:bg-danger-bg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
