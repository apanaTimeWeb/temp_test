'use client';
// RESPONSIBILITY: Accessible RHF + Zod asset creation modal with DTO limits, dirty-exit guard, and invalid focus/scroll.

import { ManagerAssetsRegisterAddModalFields } from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterAddModalFields';
import {
  ManagerAssetsRegisterCategorySelector,
  ManagerAssetsRegisterStatusSelector,
  type CategoryType,
  type StatusType,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterOptionSelectors';
import { useManagerAssetsRegisterDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterDialogA11y';
import {
  managerAssetsRegisterAssetFormSchema,
  type ManagerAssetsRegisterAssetFormData,
} from '@/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterAssetFormSchema';
import type { ManagerAssetsRegisterAsset } from '@/app/frontend_manager/manager_accounts_assets/assets_register/types/ManagerAssetsRegisterComponentTypes';
import { formatAssetsRegisterLocalIsoDate } from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterExportHelpers';
import { parseManagerAssetsDecimalToMinor } from '@/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterFormatting';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Plus, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';

interface ManagerAssetsRegisterAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddAsset: (newAsset: ManagerAssetsRegisterAsset) => void;
}

const VALIDATION_KEYS = new Set([
  'validation_name_min', 'validation_name_max', 'validation_category_invalid',
  'validation_cost_invalid', 'validation_cost_positive', 'validation_cost_max',
  'validation_location_required', 'validation_location_max', 'validation_date_required',
  'validation_date_format', 'validation_vendor_max', 'validation_serial_max', 'validation_notes_max',
]);

const DEFAULT_VALUES: () => ManagerAssetsRegisterAssetFormData = () => ({
  name: '',
  category: 'Appliance',
  purchaseValue: 0,
  location: '',
  purchaseDate: formatAssetsRegisterLocalIsoDate(new Date()),
  status: 'active',
  vendorName: '',
  serialNumber: '',
  notes: '',
});

const FIELD_ID_MAP: Record<string, string> = {
  name: 'asset-name',
  purchaseValue: 'asset-value',
  purchaseDate: 'asset-date',
  location: 'asset-location',
  vendorName: 'asset-vendor',
  serialNumber: 'asset-serial',
  notes: 'asset-notes',
};

export function ManagerAssetsRegisterAddModal({
  isOpen,
  onClose,
  onAddAsset,
}: ManagerAssetsRegisterAddModalProps) {
  const tUi = useTranslations('manager.manager_assets_register.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryType>('Appliance');
  const [selectedStatus, setSelectedStatus] = useState<StatusType>('active');
  const [showDiscardBanner, setShowDiscardBanner] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ManagerAssetsRegisterAssetFormData>({
    resolver: zodResolver(managerAssetsRegisterAssetFormSchema),
    defaultValues: DEFAULT_VALUES(),
  });

  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedCategory('Appliance');
    setSelectedStatus('active');
    setShowDiscardBanner(false);
    reset(DEFAULT_VALUES());
  }, [isOpen, reset]);

  useEffect(() => {
    if (!isOpen || !isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isOpen, isDirty]);

  const requestClose = useCallback(() => {
    if (isDirty) setShowDiscardBanner(true);
    else onClose();
  }, [isDirty, onClose]);

  useManagerAssetsRegisterDialogA11y(isOpen, dialogRef, requestClose);

  if (!isOpen) return null;

  const translateErr = (msg?: string): string | undefined =>
    msg ? (VALIDATION_KEYS.has(msg) ? tUi(msg) : tUi('validation_field_invalid')) : undefined;

  const onInvalidSubmit = (fieldErrors: FieldErrors<ManagerAssetsRegisterAssetFormData>) => {
    const firstKey = Object.keys(fieldErrors)[0];
    const elId = firstKey ? FIELD_ID_MAP[firstKey] : undefined;
    const el = elId ? document.getElementById(elId) : null;
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus();
  };

  const onValidSubmit = (data: ManagerAssetsRegisterAssetFormData) => {
    const valInPaise = parseManagerAssetsDecimalToMinor(data.purchaseValue, 2);
    onAddAsset({
      id: Date.now(),
      name: data.name.trim(),
      category: data.category,
      purchaseDate: data.purchaseDate,
      purchaseValue: valInPaise,
      currentValue: valInPaise,
      location: data.location.trim(),
      status: data.status,
      ...(data.vendorName?.trim() ? { vendorName: data.vendorName.trim() } : {}),
      ...(data.serialNumber?.trim() ? { serialNumber: data.serialNumber.trim() } : {}),
      ...(data.notes?.trim() ? { notes: data.notes.trim() } : {}),
    });
    setShowDiscardBanner(false);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-asset-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text border border-primary flex items-center justify-center shrink-0">
              <ShieldCheck size={20} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id="add-asset-title" className="text-base font-bold text-text-primary">
                {tUi('add_modal_title')}
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">{tUi('add_modal_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            aria-label={tUi('close_dialog')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {showDiscardBanner && (
          <div
            role="alert"
            className="rounded-xl border border-warning bg-warning-bg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-warning-text"
          >
            <span className="font-medium">{tUi('unsaved_changes_prompt')}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowDiscardBanner(false)}
                className="min-h-11 px-3 rounded-lg border border-border bg-card text-text-primary font-semibold cursor-pointer"
              >
                {tUi('keep_editing')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDiscardBanner(false);
                  onClose();
                }}
                className="min-h-11 px-3 rounded-lg bg-danger text-on-danger font-semibold cursor-pointer"
              >
                {tUi('discard')}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)} className="space-y-4" noValidate>
          <ManagerAssetsRegisterCategorySelector
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            setValue={setValue}
            errorMessage={translateErr(errors.category?.message)}
          />

          <ManagerAssetsRegisterAddModalFields
            register={register}
            errors={errors}
            translateErr={translateErr}
          />

          <ManagerAssetsRegisterStatusSelector
            selectedStatus={selectedStatus}
            setSelectedStatus={setSelectedStatus}
            setValue={setValue}
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={requestClose}
              className="min-h-11 px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {tUi('cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="shadow-card bg-primary border-primary text-on-primary inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border hover:opacity-95 motion-safe:transition-all cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {isSubmitting ? (
                <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Plus size={16} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{isSubmitting ? tUi('registering') : tUi('register_asset')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ManagerAssetsRegisterAddModal;
