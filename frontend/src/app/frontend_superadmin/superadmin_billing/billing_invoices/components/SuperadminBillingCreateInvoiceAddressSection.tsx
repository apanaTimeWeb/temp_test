'use client';

// RESPONSIBILITY: Address, GSTIN, email, and sanitized phone fields wired directly to RHF register/errors.
import { useTranslations } from 'next-intl';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { SuperadminCreateInvoiceFormValues } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';

interface SuperadminBillingCreateInvoiceAddressSectionProps {
  register: UseFormRegister<SuperadminCreateInvoiceFormValues>;
  errors: FieldErrors<SuperadminCreateInvoiceFormValues>;
}

export default function SuperadminBillingCreateInvoiceAddressSection({
  register,
  errors,
}: SuperadminBillingCreateInvoiceAddressSectionProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const inputBase = 'w-full rounded-xl border bg-input px-3 py-2 text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring';

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="create-invoice-legal-name" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.LEGAL_NAME_LABEL')}
          </label>
          <input id="create-invoice-legal-name" maxLength={120} type="text" placeholder="e.g. Apex Knowledge Systems Pvt Ltd" {...register('legalName')} className={`${inputBase} border-border`} />
        </div>
        <div>
          <label htmlFor="create-invoice-gstin" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.GSTIN_LABEL')}
          </label>
          <input
            id="create-invoice-gstin"
            type="text"
            placeholder="e.g. 27AABCT3518Q1ZV"
            maxLength={15}
            aria-invalid={Boolean(errors.gst)}
            {...register('gst', {
              onChange: (e) => { e.target.value = String(e.target.value).toUpperCase(); },
            })}
            className={`${inputBase} uppercase font-mono ${errors.gst ? 'border-danger-border' : 'border-border'}`}
          />
          {errors.gst && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.gst.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="create-invoice-address" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.ADDRESS_LABEL')}
          </label>
          <input id="create-invoice-address" maxLength={200} type="text" placeholder="e.g. Plot 15, Knowledge Park" {...register('billingAddress')} className={`${inputBase} border-border`} />
        </div>
        <div>
          <label htmlFor="create-invoice-city-pin" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.CITY_PIN_LABEL')}
          </label>
          <input id="create-invoice-city-pin" maxLength={100} type="text" placeholder="e.g. Lucknow, Uttar Pradesh - 226001" {...register('cityStatePin')} className={`${inputBase} border-border`} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="create-invoice-email" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.EMAIL_LABEL')}
          </label>
          <input id="create-invoice-email" maxLength={254} type="email" placeholder="e.g. accounts@library.org" aria-invalid={Boolean(errors.email)} {...register('email')} className={`${inputBase} ${errors.email ? 'border-danger-border' : 'border-border'}`} />
          {errors.email && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.email.message}</p>}
        </div>
        <div>
          <label htmlFor="create-invoice-phone" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.PHONE_LABEL')}
          </label>
          <input
            id="create-invoice-phone"
            maxLength={30}
            type="tel"
            inputMode="tel"
            placeholder="e.g. +91 98765 43210"
            {...register('phone', {
              onChange: (e) => { e.target.value = String(e.target.value).replace(/[^0-9+\-\s()]/g, ''); },
            })}
            className={`${inputBase} border-border`}
          />
        </div>
      </div>
    </>
  );
}
