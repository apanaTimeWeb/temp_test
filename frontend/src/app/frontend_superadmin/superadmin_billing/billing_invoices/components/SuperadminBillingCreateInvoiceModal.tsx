'use client';

// RESPONSIBILITY: Present the GST-compliant tax invoice creation dialog wired to RHF v7 + Zod, focus trap, and dirty-close confirmation.
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { PlusCircle, X, Check, Building2 } from 'lucide-react';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { useSuperadminBillingCreateInvoiceForm } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingCreateInvoiceForm';
import { useSuperadminBillingInvoicesModalA11y } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesModalA11y';
import SuperadminBillingCreateInvoiceAddressSection from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceAddressSection';
import SuperadminBillingCreateInvoiceTaxSection from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceTaxSection';
import SuperadminBillingCreateInvoicePaymentControls from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoicePaymentControls';

interface SuperadminBillingCreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (invoice: SuperadminBillingInvoiceSample) => Promise<void> | void;
  nextInvoiceSequence: number;
  isSubmitting?: boolean;
}

export default function SuperadminBillingCreateInvoiceModal({
  isOpen, onClose, onCreate, nextInvoiceSequence, isSubmitting = false,
}: SuperadminBillingCreateInvoiceModalProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { setMounted(true); }, []);
  useModalScrollLock(Boolean(isOpen && mounted));

  const {
    form, errors, isDirty, liveTenants, selectedLibraryOption,
    submitError, totalAmount, handleLibraryChange, requestClose, onSubmit,
  } = useSuperadminBillingCreateInvoiceForm({
    isOpen, mounted, nextInvoiceSequence,
    dirtyWarning: tCopy('COPY.UNSAVED_CHANGES_WARNING'),
    createErrorFallback: tCopy('INVOICES.CREATE_ERROR'),
    onCreate, onClose,
  });

  useSuperadminBillingInvoicesModalA11y({
    isOpen: Boolean(isOpen && mounted),
    isDirty,
    containerRef: dialogRef,
    onRequestClose: () => { void requestClose(); },
  });

  if (!isOpen || !mounted) return null;
  const { register, clearErrors } = form;

  const modalContent = (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto"
      onClick={() => { if (!isSubmitting) void requestClose(); }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 text-text-primary"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-invoice-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <PlusCircle size={20} className="text-primary-text shrink-0" aria-hidden="true" />
            <div>
              <h2 id="create-invoice-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
                {tCopy('INVOICES.CREATE_TITLE')}
              </h2>
              <p className="text-xs text-text-secondary">{tCopy('INVOICES.CREATE_SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => { if (!isSubmitting) void requestClose(); }}
            aria-label={tCopy('INVOICES.CREATE_CLOSE_ARIA')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <X size={18} />
          </button>
        </div>

        {submitError && (
          <div className="rounded-xl border border-border bg-danger-bg p-3 text-xs text-danger-text" role="alert">
            {submitError}
          </div>
        )}

        <form onSubmit={onSubmit} noValidate className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-invoice-id" className="block font-semibold uppercase tracking-wider text-text-secondary mb-1">
                {tCopy('INVOICES.INVOICE_NUMBER_LABEL')}
              </label>
              <input
                id="create-invoice-id"
                maxLength={30}
                type="text"
                required
                aria-invalid={Boolean(errors.invoiceId)}
                {...register('invoiceId')}
                className={`w-full rounded-xl border bg-input px-3 py-2 text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring font-mono ${errors.invoiceId ? 'border-danger-border' : 'border-border'}`}
              />
              {errors.invoiceId && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.invoiceId.message}</p>}
            </div>
            <div>
              <label htmlFor="create-invoice-tenant" className="font-semibold uppercase tracking-wider text-text-secondary mb-1 flex items-center gap-1">
                <Building2 size={12} className="text-primary-text" aria-hidden="true" />
                <span>{tCopy('INVOICES.TENANT_LABEL')}</span>
              </label>
              <SearchableCombobox
                id="create-invoice-tenant"
                options={[
                  ...liveTenants.map((lib): ComboboxOption => ({
                    value: lib.name,
                    label: lib.name,
                    subLabel: lib.cityStatePin ? lib.cityStatePin.split(',')[0] : undefined,
                  })),
                  { value: '__custom__', label: tCopy('INVOICES.TENANT_CUSTOM_OPTION') },
                ]}
                value={selectedLibraryOption}
                onChange={(val) => { handleLibraryChange(val); clearErrors('tenant'); }}
                aria-invalid={Boolean(errors.tenant) && selectedLibraryOption !== '__custom__'}
                placeholder={tCopy('INVOICES.TENANT_PLACEHOLDER')}
                searchPlaceholder={tCopy('INVOICES.TENANT_SEARCH_PLACEHOLDER')}
                clearable={false}
                countLabel={tCopy('INVOICES.COUNT_LIBRARIES')}
                data-testid="superadmin-billing-create-invoice-tenant-select"
              />
              {errors.tenant && selectedLibraryOption !== '__custom__' && (
                <p className="mt-1 text-xs text-danger-text" role="alert">{errors.tenant.message}</p>
              )}
            </div>
          </div>

          {selectedLibraryOption === '__custom__' && (
            <div className="p-3 rounded-xl border border-border bg-card">
              <label htmlFor="create-invoice-custom-tenant" className="block font-semibold text-text-primary mb-1">
                {tCopy('INVOICES.CUSTOM_TENANT_LABEL')}
              </label>
              <input
                id="create-invoice-custom-tenant"
                maxLength={100}
                type="text"
                required
                placeholder="e.g. Apex Knowledge Lounge"
                aria-invalid={Boolean(errors.tenant)}
                {...register('tenant')}
                data-testid="superadmin-billing-create-invoice-custom-tenant-input"
                className={`w-full rounded-xl border bg-input px-3 py-2 text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring ${errors.tenant ? 'border-danger-border' : 'border-border'}`}
              />
              {errors.tenant && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.tenant.message}</p>}
            </div>
          )}

          <SuperadminBillingCreateInvoiceAddressSection register={register} errors={errors} />
          <SuperadminBillingCreateInvoiceTaxSection register={register} errors={errors} totalAmount={totalAmount} />
          <SuperadminBillingCreateInvoicePaymentControls register={register} />

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => { void requestClose(); }}
              className="rounded-xl border border-border bg-input px-4 py-2 font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {tCopy('COPY.CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-2 font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check size={14} aria-hidden="true" />
              <span>{isSubmitting ? tCopy('INVOICES.CREATING') : tCopy('INVOICES.GENERATE_BTN')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
