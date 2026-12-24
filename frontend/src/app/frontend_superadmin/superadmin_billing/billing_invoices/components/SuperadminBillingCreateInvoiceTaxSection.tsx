'use client';

// RESPONSIBILITY: Tax mode radio buttons, numeric subtotal/discount inputs (NaN-safe setValueAs), and live GST total.
import { useLocale, useTranslations } from 'next-intl';
import { Calculator } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { SuperadminCreateInvoiceFormValues } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';
import { FormatCurrency } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesFormatters';

interface SuperadminBillingCreateInvoiceTaxSectionProps {
  register: UseFormRegister<SuperadminCreateInvoiceFormValues>;
  errors: FieldErrors<SuperadminCreateInvoiceFormValues>;
  totalAmount: number;
}

const parseOptionalNonNeg = (raw: unknown): number => {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (typeof raw !== 'string' || raw.trim() === '') return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
};

export default function SuperadminBillingCreateInvoiceTaxSection({
  register,
  errors,
  totalAmount,
}: SuperadminBillingCreateInvoiceTaxSectionProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const locale = useLocale();

  return (
    <div className="p-3 rounded-xl border border-border bg-input space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="font-bold text-text-primary flex items-center gap-1.5">
          <Calculator size={13} className="text-primary-text" aria-hidden="true" /> {tCopy('INVOICES.GST_SECTION_TITLE')}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1 cursor-pointer">
            <input type="radio" value="intra" {...register('taxType')} className="accent-primary" />
            <span className="text-text-secondary">{tCopy('INVOICES.TAX_INTRA')}</span>
          </label>
          <label className="flex items-center gap-1 cursor-pointer">
            <input type="radio" value="inter" {...register('taxType')} className="accent-primary" />
            <span className="text-text-secondary">{tCopy('INVOICES.TAX_INTER')}</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div>
          <label htmlFor="create-invoice-subtotal" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.BASE_PRICE_LABEL')}
          </label>
          <input
            id="create-invoice-subtotal"
            type="number"
            min={1}
            aria-invalid={Boolean(errors.subtotal)}
            {...register('subtotal', { setValueAs: (v: unknown) => {
              if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
              if (typeof v !== 'string' || v.trim() === '') return undefined;
              return Number(v);
            } })}
            className={`w-full rounded-xl border bg-card px-3 py-1.5 text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-focus-ring ${errors.subtotal ? 'border-danger-border' : 'border-border'}`}
          />
          {errors.subtotal && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.subtotal.message}</p>}
        </div>
        <div>
          <label htmlFor="create-invoice-discount" className="block font-semibold text-text-secondary mb-1">
            {tCopy('INVOICES.DISCOUNT_LABEL')}
          </label>
          <input
            id="create-invoice-discount"
            type="number"
            min={0}
            aria-invalid={Boolean(errors.discount)}
            {...register('discount', { setValueAs: parseOptionalNonNeg })}
            className={`w-full rounded-xl border bg-card px-3 py-1.5 text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-focus-ring ${errors.discount ? 'border-danger-border' : 'border-border'}`}
          />
          {errors.discount && <p className="mt-1 text-xs text-danger-text" role="alert">{errors.discount.message}</p>}
        </div>
        <div className="sm:text-right flex flex-col justify-end">
          <span className="text-xs text-text-secondary">{tCopy('INVOICES.TOTAL_WITH_GST')}</span>
          <span className="text-base font-black text-success-text font-mono">
            {FormatCurrency(Math.round(totalAmount * 100), 'INR', locale)}
          </span>
        </div>
      </div>

      <div className="pt-2 border-t border-border flex flex-col sm:flex-row sm:items-end gap-2">
        <div className="flex-1">
          <label htmlFor="create-invoice-promo-code" className="block font-semibold text-text-secondary mb-1">
            Promo / Coupon Code (Optional)
          </label>
          <input
            id="create-invoice-promo-code"
            type="text"
            maxLength={40}
            placeholder="e.g. WELCOME20"
            {...register('promoCode')}
            className="w-full rounded-xl border border-border bg-card px-3 py-1.5 text-text-primary font-mono uppercase focus:outline-none focus:ring-2 focus:ring-focus-ring"
          />
        </div>
        <p className="text-xs text-text-secondary sm:pb-2">Validated &amp; applied atomically on server (BigInt paise).</p>
      </div>
    </div>
  );
}
