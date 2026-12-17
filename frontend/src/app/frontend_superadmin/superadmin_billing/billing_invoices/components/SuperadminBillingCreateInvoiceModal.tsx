'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { PlusCircle, X, Check, Building2 } from 'lucide-react';
import type {
  LibraryTenantOption,
  SuperadminBillingInvoiceSample,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useSuperadminBillingInvoiceLibraries } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/hooks/useSuperadminBillingInvoiceLibraries';
import SuperadminBillingCreateInvoiceAddressSection from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceAddressSection';
import SuperadminBillingCreateInvoiceTaxSection from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceTaxSection';
import SuperadminBillingCreateInvoicePaymentControls from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoicePaymentControls';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminBillingCreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (invoice: SuperadminBillingInvoiceSample) => Promise<void> | void;
  nextInvoiceSequence: number;
  isSubmitting?: boolean;
}

export default function SuperadminBillingCreateInvoiceModal({
  isOpen,
  onClose,
  onCreate,
  nextInvoiceSequence,
  isSubmitting = false,
}: SuperadminBillingCreateInvoiceModalProps) {
  const [mounted, setMounted] = useState(false);

  const [invoiceId, setInvoiceId] = useState(`INV-2026-${String(nextInvoiceSequence).padStart(4, '0')}`);
  const [selectedLibraryOption, setSelectedLibraryOption] = useState<string>('');
  const [selectedLibraryId, setSelectedLibraryId] = useState<string>('');
  const [tenant, setTenant] = useState('');
  const [legalName, setLegalName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [cityStatePin, setCityStatePin] = useState('');
  const [gst, setGst] = useState('');
  const [taxType, setTaxType] = useState<'intra' | 'inter'>('intra');
  const [invalidField, setInvalidField] = useState<'invoiceId' | 'tenant' | 'subtotal' | 'gst' | 'email' | null>(null);
  const [subtotal, setSubtotal] = useState(15000);
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState('UPI');
  const [status, setStatus] = useState<'Paid' | 'Pending' | 'Overdue'>('Paid');
  const [billingCycle, setBillingCycle] = useState<'Monthly' | 'Annual'>('Annual');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { tenants: liveTenants } = useSuperadminBillingInvoiceLibraries(Boolean(isOpen && mounted));

  useModalScrollLock(Boolean(isOpen && mounted));

  useEffect(() => {
    setInvoiceId(`INV-2026-${String(nextInvoiceSequence).padStart(4, '0')}`);
  }, [nextInvoiceSequence]);

  const handleLibraryChange = (selectedName: string) => {
    setSelectedLibraryOption(selectedName);
    if (selectedName === '__custom__') {
      setSelectedLibraryId('');
      setTenant('');
      setLegalName('');
      setGst('');
      setBillingAddress('');
      setCityStatePin('');
      setEmail('');
      setPhone('');
    } else {
      const match = liveTenants.find((lib) => lib.name === selectedName);
      if (match) {
        setSelectedLibraryId(match.id ?? '');
        setTenant(match.name);
        setLegalName(match.legalName);
        setGst(match.gst);
        setBillingAddress(match.billingAddress);
        setCityStatePin(match.cityStatePin);
        setEmail(match.email);
        setPhone(match.phone);
        setTaxType(match.defaultTaxType);
      }
    }
  };

  if (!isOpen || !mounted) return null;

  const taxableAmount = Math.max(0, subtotal - discount);
  const cgst = taxType === 'intra' ? Math.round(taxableAmount * 0.09) : 0;
  const sgst = taxType === 'intra' ? Math.round(taxableAmount * 0.09) : 0;
  const igst = taxType === 'inter' ? Math.round(taxableAmount * 0.18) : 0;
  const totalAmount = taxableAmount + cgst + sgst + igst;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const setFieldError = (field: 'invoiceId' | 'tenant' | 'subtotal' | 'gst' | 'email', message: string) => {
      setInvalidField(field);
      setFormError(message);
    };
    setInvalidField(null);
    setFormError(null);
      if (!/^INV-2026-\d{4}$/.test(invoiceId.trim())) {
        setFieldError('invoiceId', 'Invoice Number must follow format INV-2026-XXXX (4 digits).');
        return;
      }
      if (tenant.trim().length < 2) {
        setFieldError('tenant', 'Tenant name must be at least 2 characters.');
        return;
      }
      if (!Number.isFinite(subtotal) || subtotal <= 0) {
        setFieldError('subtotal', 'Subtotal must be greater than 0.');
        return;
      }
      if (gst.trim().length > 0 && gst.trim().length !== 15) {
        setFieldError('gst', 'GSTIN must be exactly 15 characters when provided.');
        return;
      }
      if (email.trim().length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setFieldError('email', 'Billing Contact Email must be a valid email address.');
        return;
      }

      const newInvoice: SuperadminBillingInvoiceSample = {
        id: invoiceId.trim(),
        ...(selectedLibraryId ? { libraryId: selectedLibraryId } : {}),
        tenant: tenant.trim(),
        legalName: legalName.trim() || tenant.trim(),
        billingAddress: billingAddress.trim(),
        cityStatePin: cityStatePin.trim(),
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        dueDate: new Date(Date.now() + 10 * 86400000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        amount: totalAmount,
        subtotal,
        discount,
        cgst: cgst > 0 ? cgst : undefined,
        sgst: sgst > 0 ? sgst : undefined,
        igst: igst > 0 ? igst : undefined,
        status,
        method,
        gateway: method === 'Card' ? 'Stripe' : 'Razorpay',
        gst: gst.trim(),
        email: email.trim(),
        phone: phone.trim(),
        contact: 'Finance Manager',
        planName: `${billingCycle} Platform SaaS Subscription`,
        billingCycle,
        webhookVerified: true,
        items: [
          {
            description: `Platform SaaS Subscription (${billingCycle})`,
            quantity: 1,
            rate: subtotal,
            amount: subtotal,
            sacCode: '998313',
          },
        ],
      };

      try {
        await onCreate(newInvoice);
        onClose();
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Failed to create platform tax invoice.');
      }
    };

    const modalContent = (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto"
        onClick={onClose}
      >
        <div
          className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <PlusCircle size={20} className="text-primary" />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-primary">Create Platform Tax Invoice</h2>
                <p className="text-xs text-text-secondary">Generate GST-compliant SaaS invoice with automated tax calculations</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="text-secondary hover:text-primary p-1 rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer">
              <X size={18} />
            </button>
          </div>

          {formError && (
            <div className="rounded-xl border border-border bg-danger-bg p-3 text-xs text-danger" role="alert">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="create-invoice-id" className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                  Invoice Number (Sequential)
                </label>
                <input id="create-invoice-id" maxLength={30}
                  type="text"
                  required
                  value={invoiceId}
                  aria-invalid={invalidField === 'invoiceId'}
                  onChange={(e) => { setInvoiceId(e.target.value); if (invalidField === 'invoiceId') setInvalidField(null); }}
                  className={`w-full rounded-xl border bg-input px-3 py-2 text-primary focus:outline-none font-mono ${invalidField === 'invoiceId' ? 'border-danger focus:border-danger' : 'border-border focus:border-primary'}`}
                />
              </div>
              <div>
                <label htmlFor="create-invoice-tenant" className="block font-semibold uppercase tracking-wider text-secondary mb-1 flex items-center gap-1">
                  <Building2 size={12} className="text-primary" />
                  <span>Tenant / Library *</span>
                </label>
                <SearchableCombobox
                  id="create-invoice-tenant"
                  options={[
                    ...liveTenants.map((lib): ComboboxOption => ({
                      value: lib.name,
                      label: lib.name,
                      subLabel: lib.cityStatePin ? lib.cityStatePin.split(',')[0] : undefined,
                    })),
                    { value: '__custom__', label: '➕ Other / Custom Library...' },
                  ]}
                  value={selectedLibraryOption}
                  onChange={(val) => {
                    handleLibraryChange(val);
                    if (invalidField === 'tenant') setInvalidField(null);
                  }}
                  aria-invalid={invalidField === 'tenant' && selectedLibraryOption !== '__custom__'}
                  placeholder="Select Tenant / Library..."
                  searchPlaceholder="Search library or city..."
                  clearable={false}
                  countLabel="libraries"
                  data-testid="superadmin-billing-create-invoice-tenant-select"
                />
              </div>
            </div>

            {selectedLibraryOption === '__custom__' && (
              <div className="p-3 rounded-xl border border-border bg-card">
                <label htmlFor="create-invoice-custom-tenant" className="block font-semibold text-primary mb-1">
                  Custom Library Name *
                </label>
                <input id="create-invoice-custom-tenant" maxLength={100}
                  type="text"
                  required
                  placeholder="e.g. Apex Knowledge Lounge"
                  value={tenant}
                  aria-invalid={invalidField === 'tenant'}
                  onChange={(e) => { setTenant(e.target.value); if (invalidField === 'tenant') setInvalidField(null); }}
                  data-testid="superadmin-billing-create-invoice-custom-tenant-input"
                  className={`w-full rounded-xl border bg-input px-3 py-2 text-primary focus:outline-none ${invalidField === 'tenant' ? 'border-danger focus:border-danger' : 'border-border focus:border-primary'}`}
                />
              </div>
            )}

            <SuperadminBillingCreateInvoiceAddressSection
              legalName={legalName}
              setLegalName={setLegalName}
              gst={gst}
              setGst={setGst}
              billingAddress={billingAddress}
              setBillingAddress={setBillingAddress}
              cityStatePin={cityStatePin}
              setCityStatePin={setCityStatePin}
              email={email}
              setEmail={setEmail}
              phone={phone}
              setPhone={setPhone}
            />

            <SuperadminBillingCreateInvoiceTaxSection
              taxType={taxType}
              setTaxType={setTaxType}
              subtotal={subtotal}
              setSubtotal={setSubtotal}
              discount={discount}
              setDiscount={setDiscount}
              totalAmount={totalAmount}
            />

            <SuperadminBillingCreateInvoicePaymentControls
              method={method}
              setMethod={setMethod}
              status={status}
              setStatus={setStatus}
              billingCycle={billingCycle}
              setBillingCycle={setBillingCycle}
            />

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="rounded-xl border border-border bg-input px-4 py-2 font-semibold text-secondary hover:text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check size={14} />
                <span>{isSubmitting ? 'Creating...' : 'Generate Tax Invoice'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );

    return createPortal(modalContent, document.body);
  }
