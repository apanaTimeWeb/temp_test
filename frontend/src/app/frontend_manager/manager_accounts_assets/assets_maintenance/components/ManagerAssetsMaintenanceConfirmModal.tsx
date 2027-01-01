'use client';
// RESPONSIBILITY: Accessible confirmation dialog for maintenance work order status transitions.
import { useManagerAssetsMaintenanceDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceDialogA11y';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertCircle, CheckCircle2, Loader2, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

export interface MaintenanceCompleteOptions {
  costMinor?: number;
  autoPostToExpenses?: boolean;
  isPettyCashRequest?: boolean;
}

export interface ManagerAssetsMaintenanceConfirmModalProps {
  isOpen: boolean;
  logItem: MaintenanceLogItem | null;
  nextStatus: string | null;
  isSubmitting?: boolean;
  onConfirm: (mode?: string, options?: MaintenanceCompleteOptions) => void;
  onCancel: () => void;
}

export function ManagerAssetsMaintenanceConfirmModal({
  isOpen, logItem, nextStatus, isSubmitting = false, onConfirm, onCancel,
}: ManagerAssetsMaintenanceConfirmModalProps) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const active = isOpen && Boolean(logItem) && Boolean(nextStatus);
  const [selectedMode, setSelectedMode] = useState<'CASH' | 'UPI' | 'CARD' | 'BANK'>('CASH');
  const [finalCostRupees, setFinalCostRupees] = useState('');
  const [autoPost, setAutoPost] = useState(true);
  const [isPettyCash, setIsPettyCash] = useState(true);
  useModalScrollLock(active);
  const dialogRef = useManagerAssetsMaintenanceDialogA11y(active, onCancel, isSubmitting);

  useEffect(() => {
    if (!logItem) return;
    const isBank = logItem.expensePaymentSource === 'bank_direct';
    setSelectedMode(isBank ? 'BANK' : 'CASH');
    setIsPettyCash(!isBank);
    // FIN-09: Default auto-post ON when an initially zero-estimate ticket receives its real repair cost on completion.
    setAutoPost(logItem.cost === 0 ? true : logItem.autoPostToExpenses !== false);
    setFinalCostRupees(logItem.cost > 0 ? String(Number((logItem.cost / 100).toFixed(2))) : '0');
  }, [logItem]);

  if (!active || !logItem || !nextStatus) return null;
  const isCompleting = nextStatus === 'completed';
  const parsedRupees = Number.parseFloat(finalCostRupees);
  const effectiveCostMinor = Number.isFinite(parsedRupees) && parsedRupees >= 0 ? Math.round(parsedRupees * 100) : logItem.cost;
  const needsPaymentMode = isCompleting && effectiveCostMinor > 0 && autoPost;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="maintenance-confirm-title"
      aria-describedby="maintenance-confirm-desc"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !isSubmitting) onCancel(); }}
    >
      <div ref={dialogRef} tabIndex={-1} className="relative w-full max-w-md rounded-2xl border border-border bg-overlay p-6 shadow-dialog space-y-4 focus:outline-none">
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onCancel}
          className="absolute right-3 top-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          aria-label={tUi('close_dialog')}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pr-10">
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${isCompleting ? 'bg-success-bg text-success-text border-success' : 'bg-info-bg text-info-text border-info'}`}>
            {isCompleting ? <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /> : <Wrench size={18} strokeWidth={2} aria-hidden="true" />}
          </div>
          <div>
            <h2 id="maintenance-confirm-title" className="text-base font-bold text-text-primary">
              {isCompleting ? tUi('confirm_complete_title') : tUi('confirm_start_title')}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {tUi('asset')}: <span className="font-semibold text-text-primary">{logItem.assetName}</span>
            </p>
          </div>
        </div>

        <div id="maintenance-confirm-desc" className="mt-3 text-xs text-text-secondary space-y-2.5 leading-relaxed">
          <p>{tUi('confirm_transition_body', { from: logItem.status.toUpperCase(), to: nextStatus.toUpperCase() })}</p>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <p><span className="text-text-secondary font-medium">{tUi('issue')}:</span> <span className="text-text-primary font-semibold">{displayValue(logItem.issue)}</span></p>
            <p><span className="text-text-secondary font-medium">{tUi('vendor')}:</span> <span className="text-text-primary font-semibold">{displayValue(logItem.vendor)}</span></p>
          </div>
          <p className="text-warning-text flex items-center gap-1.5 font-medium">
            <AlertCircle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            <span>{tUi('confirm_transition_notice')}</span>
          </p>
          {isCompleting && (
            <div className="space-y-2.5 pt-1 border-t border-border">
              <div>
                <label htmlFor="maintenance-final-cost" className="block text-xs font-semibold text-text-secondary mb-1">
                  {tUi('final_repair_cost_label')}
                </label>
                <input
                  id="maintenance-final-cost"
                  name="finalCost"
                  type="number"
                  min="0"
                  step="0.01"
                  value={finalCostRupees}
                  onChange={(e) => setFinalCostRupees(e.target.value)}
                  className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                />
              </div>
              {effectiveCostMinor > 0 && (
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-xs text-text-primary cursor-pointer">
                    <input id="man-assets-maintenance-confirm-modal-checkbox-2" name="man-assets-maintenance-confirm-modal-checkbox-2"
                      type="checkbox"
                      checked={autoPost}
                      onChange={(e) => setAutoPost(e.target.checked)}
                      className="rounded border-border accent-primary"
                    />
                    <span>{tUi('auto_post_on_complete_label')}</span>
                  </label>
                  {autoPost && (
                    <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                      <input id="man-assets-maintenance-confirm-modal-checkbox" name="man-assets-maintenance-confirm-modal-checkbox"
                        type="checkbox"
                        checked={isPettyCash}
                        onChange={(e) => {
                          setIsPettyCash(e.target.checked);
                          if (e.target.checked) setSelectedMode('CASH');
                        }}
                        className="rounded border-border accent-primary"
                      />
                      <span>{tUi('mark_petty_cash_request_label')}</span>
                    </label>
                  )}
                </div>
              )}
            </div>
          )}
          {needsPaymentMode && (
            <div className="pt-1">
              <label htmlFor="maintenance-expense-mode" className="block text-xs font-semibold text-text-secondary mb-1">
                {tUi('payment_mode_label')}
              </label>
              <select
                id="maintenance-expense-mode"
                name="mode"
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'BANK')}
                className="w-full min-h-11 rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <option value="CASH">{tUi('mode_cash')}</option>
                <option value="UPI">{tUi('mode_upi')}</option>
                <option value="CARD">{tUi('mode_card')}</option>
                <option value="BANK">{tUi('mode_bank')}</option>
              </select>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button type="button" disabled={isSubmitting} onClick={onCancel} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">
            {tUi('cancel')}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() =>
              onConfirm(
                needsPaymentMode ? selectedMode : undefined,
                isCompleting
                  ? { costMinor: effectiveCostMinor, autoPostToExpenses: autoPost, isPettyCashRequest: autoPost && isPettyCash }
                  : undefined,
              )
            }
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold hover:opacity-95 cursor-pointer border disabled:opacity-60 ${isCompleting ? 'bg-success border-success text-on-success' : 'bg-info border-info text-on-info'}`}
          >
            {isSubmitting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : isCompleting ? <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /> : <Wrench size={18} strokeWidth={2} aria-hidden="true" />}
            <span>{tUi('confirm_advance_btn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ManagerAssetsMaintenanceConfirmModal;
