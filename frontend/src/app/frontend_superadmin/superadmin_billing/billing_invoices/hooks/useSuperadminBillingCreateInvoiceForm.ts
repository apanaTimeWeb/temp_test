// RESPONSIBILITY: Own React Hook Form v7 + Zod state, tenant auto-fill, tax math, first-invalid focus, and dirty-close guard for CreateInvoiceModal.
// FLOW: CreateInvoiceModal -> useSuperadminBillingCreateInvoiceForm -> onCreate prop.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSuperadminBillingInvoiceLibraries } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoiceLibraries';
import { useSuperadminBillingInvoicesConfirm } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoicesConfirm';
import {
  SUPERADMIN_CREATE_INVOICE_FORM_SCHEMA,
  type SuperadminCreateInvoiceFormValues,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import {
  buildInvoiceFromFormValues,
  computeInvoiceGstSplit,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesMappers';
import { formatBillingInvoicesErrorTag } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';

interface UseCreateInvoiceFormArgs {
  isOpen: boolean;
  mounted: boolean;
  nextInvoiceSequence: number;
  dirtyWarning: string;
  createErrorFallback: string;
  onCreate: (invoice: SuperadminBillingInvoiceSample) => Promise<void> | void;
  onClose: () => void;
}

const FIELD_ID_MAP: Partial<Record<keyof SuperadminCreateInvoiceFormValues, string>> = {
  invoiceId: 'create-invoice-id', tenant: 'create-invoice-custom-tenant', legalName: 'create-invoice-legal-name',
  gst: 'create-invoice-gstin', billingAddress: 'create-invoice-address', cityStatePin: 'create-invoice-city-pin',
  email: 'create-invoice-email', phone: 'create-invoice-phone', subtotal: 'create-invoice-subtotal', discount: 'create-invoice-discount', promoCode: 'create-invoice-promo-code',
};

const makeDefaults = (invoiceId: string): SuperadminCreateInvoiceFormValues => ({
  invoiceId, tenant: '', legalName: '', billingAddress: '', cityStatePin: '',
  gst: '', subtotal: 0, discount: 0, promoCode: '', taxType: 'intra', method: 'UPI',
  status: 'Pending', billingCycle: 'Monthly', email: '', phone: '',
});

export function useSuperadminBillingCreateInvoiceForm({
  isOpen, mounted, nextInvoiceSequence, dirtyWarning, createErrorFallback, onCreate, onClose,
}: UseCreateInvoiceFormArgs) {
  const confirm = useSuperadminBillingInvoicesConfirm();
  const [selectedLibraryOption, setSelectedLibraryOption] = useState('');
  const [selectedLibraryId, setSelectedLibraryId] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const currentYear = new Date().getFullYear();
  const defaultId = `INV-${currentYear}-${String(nextInvoiceSequence).padStart(4, '0')}`;

  const form = useForm<SuperadminCreateInvoiceFormValues>({
    resolver: zodResolver(SUPERADMIN_CREATE_INVOICE_FORM_SCHEMA),
    defaultValues: makeDefaults(defaultId),
  });

  const { tenants: liveTenants } = useSuperadminBillingInvoiceLibraries(Boolean(isOpen && mounted));
  const { reset, setValue, watch, handleSubmit, formState: { isDirty, errors } } = form;

  useEffect(() => {
    if (!isOpen) return;
    setSubmitError(null);
    setSelectedLibraryOption('');
    setSelectedLibraryId('');
    reset(makeDefaults(defaultId));
  }, [isOpen, defaultId, reset]);

  const handleLibraryChange = useCallback((selectedName: string) => {
    setSelectedLibraryOption(selectedName);
    if (selectedName === '__custom__') {
      setSelectedLibraryId('');
      (['tenant', 'legalName', 'gst', 'billingAddress', 'cityStatePin', 'email', 'phone'] as const)
        .forEach((key) => setValue(key, '', { shouldDirty: true }));
      return;
    }
    const match = liveTenants.find((lib) => lib.name === selectedName);
    if (!match) return;
    setSelectedLibraryId(match.id ?? '');
    setValue('tenant', match.name, { shouldDirty: true, shouldValidate: true });
    setValue('legalName', match.legalName, { shouldDirty: true });
    setValue('gst', match.gst, { shouldDirty: true });
    setValue('billingAddress', match.billingAddress, { shouldDirty: true });
    setValue('cityStatePin', match.cityStatePin, { shouldDirty: true });
    setValue('email', match.email, { shouldDirty: true });
    setValue('phone', match.phone, { shouldDirty: true });
    setValue('taxType', match.defaultTaxType, { shouldDirty: true });
  }, [liveTenants, setValue]);

  const requestClose = useCallback(async () => {
    if (isDirty) {
      const ok = await confirm(dirtyWarning, { destructive: true });
      if (!ok) return;
    }
    onClose();
  }, [isDirty, confirm, dirtyWarning, onClose]);

  const totalAmount = computeInvoiceGstSplit({
    subtotal: Number(watch('subtotal')) || 0,
    discount: Number(watch('discount')) || 0,
    taxType: watch('taxType') === 'inter' ? 'inter' : 'intra',
  }).totalAmount;

  const focusFirstInvalid = (fieldErrors: FieldErrors<SuperadminCreateInvoiceFormValues>) => {
    const firstKey = Object.keys(fieldErrors)[0] as keyof SuperadminCreateInvoiceFormValues | undefined;
    if (!firstKey) return;
    const msg = fieldErrors[firstKey]?.message;
    if (typeof msg === 'string') setSubmitError(msg);
    const id = firstKey === 'tenant' && selectedLibraryOption !== '__custom__' ? 'create-invoice-tenant' : FIELD_ID_MAP[firstKey];
    const el = id ? document.getElementById(id) : null;
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus(); }
  };

  const onValid = async (values: SuperadminCreateInvoiceFormValues) => {
    setSubmitError(null);
    try {
      await onCreate(buildInvoiceFromFormValues(values, selectedLibraryId));
      reset(makeDefaults(defaultId));
      onClose();
    } catch (err) {
      setSubmitError(`${createErrorFallback}${formatBillingInvoicesErrorTag(err)}`);
    }
  };

  return {
    form, errors, isDirty, liveTenants, selectedLibraryOption,
    submitError, totalAmount, handleLibraryChange, requestClose,
    onSubmit: handleSubmit(onValid, focusFirstInvalid),
  };
}
