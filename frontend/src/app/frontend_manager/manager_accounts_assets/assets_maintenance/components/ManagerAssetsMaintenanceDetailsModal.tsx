'use client';
// RESPONSIBILITY: Accessible maintenance ticket details modal with print and status-advance trigger.
import { useManagerAssetsMaintenanceDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceDialogA11y';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, Building2, Calendar, CheckCircle2, Clock, IndianRupee, Printer, ShieldAlert, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  isOpen: boolean;
  logItem: MaintenanceLogItem | null;
  formatCurrency: (val: number) => string;
  onClose: () => void;
  onAdvanceStatus?: (id: number, currentStatus: string) => void;
}

export function ManagerAssetsMaintenanceDetailsModal({
  isOpen, logItem, formatCurrency, onClose, onAdvanceStatus,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const active = isOpen && Boolean(logItem);
  useModalScrollLock(active);
  const dialogRef = useManagerAssetsMaintenanceDialogA11y(active, onClose);

  if (!active || !logItem) return null;

  const priorityClass =
    logItem.priority === 'emergency' ? 'bg-danger-bg text-danger-text border-danger'
      : logItem.priority === 'urgent' ? 'bg-warning-bg text-warning-text border-warning'
        : 'bg-success-bg text-success-text border-success';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-details-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className="relative w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus:outline-none">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center shrink-0">
              <Wrench size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary">
                  {tUi('details_ticket_badge', { id: logItem.backendId ?? logItem.id })}
                </span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border uppercase ${priorityClass}`}>
                  <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
                  {tUi(`priority_${logItem.priority ?? 'routine'}`)}
                </span>
                {logItem.type && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-surface-highlight border border-border text-text-secondary uppercase font-semibold">
                    {tUi(`type_${logItem.type}`)}
                  </span>
                )}
              </div>
              <h2 id="ticket-details-title" className="text-base font-bold text-text-primary mt-1 break-words">{logItem.assetName}</h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={tUi('close_dialog')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-surface-highlight border border-border">
          <span className="text-xs text-text-secondary font-medium">{tUi('work_order_status')}</span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${logItem.status === 'completed' ? 'bg-success-bg text-success-text border-success' : logItem.status === 'in-progress' ? 'bg-info-bg text-info-text border-info' : 'bg-warning-bg text-warning-text border-warning'}`}>
            {logItem.status === 'completed' ? <><CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('completed')}</span></> : logItem.status === 'in-progress' ? <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('in_progress')}</span></> : <><Clock size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('pending_service')}</span></>}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
          <span className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
            <AlertTriangle size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />
            {tUi('reported_issue_scope')}
          </span>
          <p className="text-xs text-text-primary leading-relaxed font-medium mt-1">{displayValue(logItem.issue)}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium"><Calendar size={18} strokeWidth={2} aria-hidden="true" /> {tUi('reported_date')}</span>
            <p className="font-semibold text-text-primary font-mono">{displayValue(logItem.reportedDate)}</p>
          </div>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium"><Calendar size={18} strokeWidth={2} aria-hidden="true" /> {tUi('scheduled_date')}</span>
            <p className="font-semibold text-text-primary font-mono">{displayValue(logItem.scheduledDate)}</p>
          </div>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium"><Building2 size={18} strokeWidth={2} aria-hidden="true" /> {tUi('assigned_vendor')}</span>
            <p className="font-semibold text-text-primary break-words">{displayValue(logItem.vendor)}</p>
          </div>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium"><IndianRupee size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" /> {tUi('cost_inr')}</span>
            <p className="font-semibold font-mono text-success-text text-sm">{formatCurrency(logItem.cost)}</p>
          </div>
        </div>

        {logItem.cost > 0 && (
          <div className="p-3 rounded-xl bg-success-bg border border-success text-xs flex flex-wrap items-center justify-between gap-2 text-success-text">
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('accounts_ledger_sync_label')}</span>
            </span>
            <span className="font-semibold text-success-text bg-card px-2.5 py-0.5 rounded-full border border-success">{tUi('auto_posted_expenses_badge')}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer">
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('print_work_order')}</span>
          </button>
          <div className="flex items-center gap-2 justify-end">
            <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer">
              {tUi('close')}
            </button>
            {logItem.status !== 'completed' && onAdvanceStatus && (
              <button
                type="button"
                onClick={() => { onClose(); onAdvanceStatus(logItem.id, logItem.status); }}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer border ${logItem.status === 'pending' ? 'border-warning bg-warning-bg text-warning-text' : 'border-success bg-success-bg text-success-text'}`}
              >
                {logItem.status === 'pending' ? <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('start_work_action')}</span></> : <><CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('mark_completed_action')}</span></>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
