'use client';

// RESPONSIBILITY: Payment method, invoice status, and billing cadence selects bound to RHF register.
import { useTranslations } from 'next-intl';
import type { UseFormRegister } from 'react-hook-form';
import type { SuperadminCreateInvoiceFormValues } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';

interface SuperadminBillingCreateInvoicePaymentControlsProps {
  register: UseFormRegister<SuperadminCreateInvoiceFormValues>;
}

export default function SuperadminBillingCreateInvoicePaymentControls({
  register,
}: SuperadminBillingCreateInvoicePaymentControlsProps) {
  const tCopy = useTranslations('SUPERADMIN_BILLING');
  const selectClass = 'w-full rounded-xl border border-border bg-input px-3 py-2 text-text-primary cursor-pointer focus:outline-none focus:ring-2 focus:ring-focus-ring';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div>
        <label htmlFor="create-invoice-method" className="block font-semibold text-text-secondary mb-1">
          {tCopy('INVOICES.METHOD_LABEL')}
        </label>
        <select id="create-invoice-method" {...register('method')} className={selectClass}>
          <option value="UPI" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_UPI')}</option>
          <option value="Card" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_CARD')}</option>
          <option value="NetBanking" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_NETBANKING')}</option>
          <option value="Bank Transfer" className="bg-popover text-text-primary">{tCopy('INVOICES.METHOD_BANK')}</option>
        </select>
      </div>
      <div>
        <label htmlFor="create-invoice-status" className="block font-semibold text-text-secondary mb-1">
          {tCopy('INVOICES.STATUS_LABEL')}
        </label>
        <select id="create-invoice-status" {...register('status')} className={selectClass}>
          <option value="Pending" className="bg-popover text-text-primary">{tCopy('INVOICES.STATUS_PENDING_VERIFY')}</option>
          <option value="Overdue" className="bg-popover text-text-primary">{tCopy('COPY.OVERDUE')}</option>
        </select>
      </div>
      <div>
        <label htmlFor="create-invoice-cycle" className="block font-semibold text-text-secondary mb-1">
          {tCopy('INVOICES.CYCLE_LABEL')}
        </label>
        <select id="create-invoice-cycle" {...register('billingCycle')} className={selectClass}>
          <option value="Monthly" className="bg-popover text-text-primary">{tCopy('INVOICES.CYCLE_MONTHLY')}</option>
          <option value="Half-Yearly" className="bg-popover text-text-primary">{tCopy('INVOICES.CYCLE_HALF_YEARLY')}</option>
          <option value="Annual" className="bg-popover text-text-primary">{tCopy('INVOICES.CYCLE_ANNUAL')}</option>
        </select>
      </div>
    </div>
  );
}
