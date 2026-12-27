'use client';
// RESPONSIBILITY: RHF v7 + Zod maintenance order creation dialog with dirty-exit guard and DTO limits.
import { ManagerAssetsMaintenanceAutoExpenseCard } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceAutoExpenseCard';
import { ManagerAssetsMaintenanceOptionSelectors, type PriorityOption, type TypeOption } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceOptionSelectors';
import { MANAGER_MAINTENANCE_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import { useManagerMaintenanceAssetOptions } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceData';
import { useManagerAssetsMaintenanceDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceDialogA11y';
import { managerAssetsMaintenanceOrderSchema, type ManagerAssetsMaintenanceOrderFormData } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/schemas/ManagerAssetsMaintenanceSchema';
import type { MaintenanceLogItem } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/types/ManagerAssetsMaintenanceTypes';
import { MAINTENANCE_CURRENCY_SYMBOL, formatMaintenanceLocalIsoDate } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceExportHelpers';
import { parseManagerAssetsMaintenanceDecimalToMinor } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/utils/ManagerAssetsMaintenanceFormatting';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Calendar, IndianRupee, Loader2, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, useWatch, type FieldErrors } from 'react-hook-form';

interface Props {
  isOpen: boolean;
  isCreating?: boolean;
  onClose: () => void;
  onAddOrder: (newLog: MaintenanceLogItem) => Promise<boolean> | boolean | void;
}

const INPUT_CLASS = 'w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-xs text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus';

const FIELD_ORDER: Array<{ name: keyof ManagerAssetsMaintenanceOrderFormData; id: string }> = [
  { name: 'assetName', id: 'assetName-combobox' },
  { name: 'issue', id: 'maintenance-issue' },
  { name: 'vendor', id: 'maintenance-vendor' },
  { name: 'cost', id: 'maintenance-cost' },
  { name: 'scheduledDate', id: 'maintenance-scheduledDate' },
];

export function ManagerAssetsMaintenanceAddModal({ isOpen, isCreating = false, onClose, onAddOrder }: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  const tErrors = useTranslations('manager.manager_assets_maintenance.errors');
  const assetsQuery = useManagerMaintenanceAssetOptions(isOpen);
  const assetsSource = assetsQuery.options;
  const [selectedPriority, setSelectedPriority] = useState<PriorityOption>('routine');
  const [selectedType, setSelectedType] = useState<TypeOption>('preventive');
  const [autoPostToExpenses, setAutoPostToExpenses] = useState(true);
  const [expensePaymentSource, setExpensePaymentSource] = useState<'petty_cash' | 'bank_direct'>('petty_cash');
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const defaultValues = useMemo<ManagerAssetsMaintenanceOrderFormData>(() => ({
    assetName: '', issue: '', vendor: '', cost: 0, scheduledDate: formatMaintenanceLocalIsoDate(new Date()), priority: 'routine', maintenanceType: 'preventive',
  }), []);

  const { register, handleSubmit, setValue, setError, control, reset, formState: { errors, isSubmitting, isDirty } } =
    useForm<ManagerAssetsMaintenanceOrderFormData>({ resolver: zodResolver(managerAssetsMaintenanceOrderSchema), defaultValues });

  const busy = isSubmitting || isCreating;
  const selectedAssetName = useWatch({ control, name: 'assetName' });
  const watchedCost = useWatch({ control, name: 'cost' });

  const requestClose = useCallback(() => {
    if (busy) return;
    if (isDirty) { setShowDiscardConfirm(true); return; }
    setShowDiscardConfirm(false);
    reset(defaultValues);
    onClose();
  }, [busy, isDirty, reset, defaultValues, onClose]);

  const confirmDiscard = useCallback(() => {
    setShowDiscardConfirm(false);
    reset(defaultValues);
    onClose();
  }, [reset, defaultValues, onClose]);

  useModalScrollLock(isOpen);
  const dialogRef = useManagerAssetsMaintenanceDialogA11y(isOpen, requestClose, busy);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedPriority('routine');
    setSelectedType('preventive');
    setShowDiscardConfirm(false);
    reset(defaultValues);
  }, [isOpen, reset, defaultValues]);

  useEffect(() => {
    if (!isOpen || !isDirty) return undefined;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isOpen, isDirty]);

  const assetOptions: ComboboxOption[] = useMemo(() =>
    assetsSource.map((a) => ({
      value: a.name,
      label: a.name,
      subLabel: `${a.category}${a.location ? ` · ${a.location}` : ''}`,
      badge: a.status,
    })), [assetsSource]);

  if (!isOpen) return null;

  const handleInvalid = (fieldErrors: FieldErrors<ManagerAssetsMaintenanceOrderFormData>) => {
    const first = FIELD_ORDER.find((f) => Boolean(fieldErrors[f.name]));
    const el = first ? document.getElementById(first.id) : null;
    if (!el) return;
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.focus();
  };

  const onValidSubmit = async (data: ManagerAssetsMaintenanceOrderFormData) => {
    const matched = assetsSource.find((a) => a.name === data.assetName.trim() || a.id === data.assetName.trim());
    if (!matched?.id) {
      setError('assetName', { type: 'manual', message: tUi('validation_select_valid_asset') });
      return;
    }
    const costMinor = data.cost !== undefined && String(data.cost).trim() !== ''
      ? parseManagerAssetsMaintenanceDecimalToMinor(data.cost, 2)
      : 0;
    const ok = await onAddOrder({
      id: Date.now(), assetId: matched.id, assetName: matched.name, issue: data.issue.trim(),
      reportedDate: formatMaintenanceLocalIsoDate(new Date()), scheduledDate: data.scheduledDate,
      vendor: data.vendor?.trim() ?? '', cost: costMinor, status: 'pending',
      priority: selectedPriority, type: selectedType,
      autoPostToExpenses: costMinor > 0 ? autoPostToExpenses : false,
      expensePaymentSource: costMinor > 0 ? expensePaymentSource : undefined,
    });
    if (ok !== false) { setShowDiscardConfirm(false); reset(defaultValues); onClose(); }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="add-maintenance-title" className="fixed inset-0 z-30 flex items-center justify-center bg-page/80 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}>
      <div ref={dialogRef} tabIndex={-1} className="w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus:outline-none">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
              <Wrench size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="add-maintenance-title" className="text-base font-bold text-text-primary">{tUi('log_maintenance_request')}</h2>
              <p className="text-xs text-text-secondary mt-0.5">{tUi('add_modal_subtitle')}</p>
            </div>
          </div>
          <button type="button" disabled={busy} onClick={requestClose} aria-label={tUi('close_dialog')} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-50">
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {showDiscardConfirm && (
          <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-warning bg-warning-bg p-3">
            <span className="text-xs font-medium text-warning-text">{tUi('confirm_discard_unsaved')}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setShowDiscardConfirm(false)} className="min-h-11 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-text-primary">{tUi('keep_editing')}</button>
              <button type="button" onClick={confirmDiscard} className="min-h-11 rounded-lg bg-danger px-3 text-xs font-semibold text-on-danger">{tUi('discard_changes')}</button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onValidSubmit, handleInvalid)} className="space-y-4" noValidate>
          <ManagerAssetsMaintenanceOptionSelectors selectedPriority={selectedPriority} setSelectedPriority={setSelectedPriority} selectedType={selectedType} setSelectedType={setSelectedType} setValue={setValue} />

          <div>
            <label htmlFor="assetName-combobox" className="text-xs font-semibold text-text-secondary flex items-center justify-between mb-1">
              <span>{tUi('select_registered_asset')}</span>
              <span className="font-normal">{tUi('from_asset_register')}</span>
            </label>
            <SearchableCombobox
              id="assetName-combobox"
              options={assetOptions}
              value={selectedAssetName}
              onChange={(val) => setValue('assetName', val, { shouldDirty: true, shouldValidate: true })}
              placeholder={tUi('asset_combobox_placeholder')}
              searchPlaceholder={tUi('asset_combobox_search')}
              aria-label={tUi('select_registered_asset')}
              aria-invalid={Boolean(errors.assetName)}
              aria-describedby={errors.assetName ? 'assetName-error' : undefined}
            />
            {assetsQuery.isError && (
              <div role="alert" className="mt-1.5 flex items-center justify-between gap-2 rounded-lg border border-danger bg-danger-bg px-2.5 py-1.5 text-xs text-danger-text">
                <span>{assetsQuery.error}</span>
                <button type="button" onClick={() => void assetsQuery.refetch()} className="min-h-11 rounded border border-danger bg-card px-3 py-1 font-semibold hover:bg-surface-hover cursor-pointer">
                  {tErrors('RETRY')}
                </button>
              </div>
            )}
            {errors.assetName && <p id="assetName-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">{errors.assetName.message}</p>}
          </div>

          <div>
            <label htmlFor="maintenance-issue" className="text-xs font-semibold text-text-secondary block mb-1">{tUi('issue_description_label')}</label>
            <textarea maxLength={MANAGER_MAINTENANCE_LIMITS.ISSUE_MAX} id="maintenance-issue" rows={2} placeholder={tUi('issue_placeholder')} className={`${INPUT_CLASS} ${errors.issue ? 'border-danger' : ''}`} aria-invalid={Boolean(errors.issue)} aria-describedby={errors.issue ? 'issue-error' : undefined} {...register('issue')} />
            {errors.issue && <p id="issue-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">{errors.issue.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="maintenance-vendor" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-1">
                <Building2 size={18} strokeWidth={2} aria-hidden="true" />
                {tUi('assigned_vendor_optional')}
              </label>
              <input maxLength={MANAGER_MAINTENANCE_LIMITS.VENDOR_MAX} id="maintenance-vendor" type="text" placeholder={tUi('vendor_placeholder')} className={INPUT_CLASS} {...register('vendor')} />
            </div>
            <div>
              <label htmlFor="maintenance-cost" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-1">
                <IndianRupee size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />
                {tUi('estimated_cost_label', { symbol: MAINTENANCE_CURRENCY_SYMBOL })}
              </label>
              <input id="maintenance-cost" type="number" min="0" step="0.01" placeholder="e.g. 1500" className={`${INPUT_CLASS} ${errors.cost ? 'border-danger' : ''}`} aria-invalid={Boolean(errors.cost)} aria-describedby={errors.cost ? 'cost-error' : undefined} {...register('cost')} />
              {errors.cost && <p id="cost-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">{errors.cost.message}</p>}
            </div>
          </div>

          <ManagerAssetsMaintenanceAutoExpenseCard costValue={Number(watchedCost) || 0} autoPostToExpenses={autoPostToExpenses} setAutoPostToExpenses={setAutoPostToExpenses} expensePaymentSource={expensePaymentSource} setExpensePaymentSource={setExpensePaymentSource} />

          <div>
            <label htmlFor="maintenance-scheduledDate" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5 mb-1">
              <Calendar size={18} strokeWidth={2} aria-hidden="true" />
              {tUi('scheduled_date_required')}
            </label>
            <input id="maintenance-scheduledDate" type="date" className={`${INPUT_CLASS} ${errors.scheduledDate ? 'border-danger' : ''}`} aria-invalid={Boolean(errors.scheduledDate)} aria-describedby={errors.scheduledDate ? 'scheduledDate-error' : undefined} {...register('scheduledDate')} />
            {errors.scheduledDate && <p id="scheduledDate-error" role="alert" className="text-danger-text text-xs mt-1 font-medium">{errors.scheduledDate.message}</p>}
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-border">
            <button type="button" disabled={busy} onClick={requestClose} className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50">{tUi('cancel')}</button>
            <button type="submit" disabled={busy} className="bg-primary border-primary text-on-primary inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border hover:opacity-95 cursor-pointer disabled:opacity-60">
              {busy ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Wrench size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{busy ? tUi('logging_order') : tUi('log_maintenance_order')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ManagerAssetsMaintenanceAddModal;
