'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { PlusCircle, X, Check, Building2 } from 'lucide-react';
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { apiFetch } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_BILLING_INVOICES_API } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';
import {
  CANONICAL_LIBRARY_TENANTS,
  type LibraryTenantOption,
} from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/constants/SuperadminBillingCanonicalTenants';
import SuperadminBillingCreateInvoiceAddressSection from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceAddressSection';
import SuperadminBillingCreateInvoiceTaxSection from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoiceTaxSection';
import SuperadminBillingCreateInvoicePaymentControls from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingCreateInvoicePaymentControls';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

export { CANONICAL_LIBRARY_TENANTS, type LibraryTenantOption };

interface SuperadminBillingCreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (invoice: SuperadminBillingInvoiceSample) => void;
  nextInvoiceSequence: number;
}

export default function SuperadminBillingCreateInvoiceModal({
  isOpen,
  onClose,
  onCreate,
  nextInvoiceSequence,
}: SuperadminBillingCreateInvoiceModalProps) {
  const [mounted, setMounted] = useState(false);
  const [liveTenants, setLiveTenants] = useState<LibraryTenantOption[]>([]);

  const [invoiceId, setInvoiceId] = useState(`INV-2026-${String(nextInvoiceSequence).padStart(4, '0')}`);
  const [selectedLibraryOption, setSelectedLibraryOption] = useState<string>('');
  const [tenant, setTenant] = useState('');
  const [legalName, setLegalName] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [cityStatePin, setCityStatePin] = useState('');
  const [gst, setGst] = useState('');
  const [taxType, setTaxType] = useState<'intra' | 'inter'>('intra');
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

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void apiFetch<unknown>(`${SUPERADMIN_BILLING_INVOICES_API.libraries}?limit=100&page=1`)
      .then((res) => {
        if (!active) return;
        const items = extractSuperadminArray(res) ?? [];
        const mapped = items
          .map((item): LibraryTenantOption | null => {
            const rec = (item ?? {}) as Record<string, unknown>;
            const name = String(rec.name ?? '').trim();
            if (!name) return null;
            const city = String(rec.city ?? rec.location ?? '').trim();
            const state = String(rec.state ?? '').trim();
            return {
              name,
              legalName: String(rec.legalName ?? rec.legalBusinessName ?? name),
              gst: String(rec.gstin ?? rec.gst ?? ''),
              billingAddress: String(rec.address ?? rec.billingAddress ?? ''),
              cityStatePin: [city, state].filter(Boolean).join(', '),
              email: String(rec.email ?? ''),
              phone: String(rec.phone ?? rec.contactNumber ?? ''),
              defaultTaxType: 'intra',
            };
          })
          .filter((x): x is LibraryTenantOption => x !== null);
        setLiveTenants(mapped);
      })
      .catch(() => {
        if (active) setLiveTenants([]);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useModalScrollLock(Boolean(isOpen && mounted));

  useEffect(() => {
    setInvoiceId(`INV-2026-${String(nextInvoiceSequence).padStart(4, '0')}`);
  }, [nextInvoiceSequence]);

  const handleLibraryChange = (selectedName: string) => {
    setSelectedLibraryOption(selectedName);
    if (selectedName === '__custom__') {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
      if (tenant.trim().length < 2) {
        setFormError('Tenant name must be at least 2 characters.');
        return;
      }
      if (!Number.isFinite(subtotal) || subtotal <= 0) {
        setFormError('Subtotal must be greater than 0.');
        return;
      }
      if (gst.trim().length > 0 && gst.trim().length !== 15) {
        setFormError('GSTIN must be exactly 15 characters when provided.');
        return;
      }

      const newInvoice: SuperadminBillingInvoiceSample = {
        id: invoiceId.trim(),
        tenant: tenant.trim(),
        legalName: legalName.trim() || tenant.trim(),
        billingAddress: billingAddress.trim() || 'Central Office',
        cityStatePin: cityStatePin.trim() || 'New Delhi - 110001',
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
        gst: gst.trim() || '09AAATC1234F1Z5',
        email: email.trim() || 'billing@library.org',
        phone: phone.trim() || '+91 98765 43210',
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

      onCreate(newInvoice);
      onClose();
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

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                  Invoice Number (Sequential)
                </label>
                <input maxLength={30}
                  type="text"
                  required
                  value={invoiceId}
                  onChange={(e) => setInvoiceId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-primary focus:border-primary focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase tracking-wider text-secondary mb-1 flex items-center gap-1">
                  <Building2 size={12} className="text-primary" />
                  <span>Tenant / Library *</span>
                </label>
                <SearchableCombobox
                  options={[
                    ...liveTenants.map((lib): ComboboxOption => ({
                      value: lib.name,
                      label: lib.name,
                      subLabel: lib.cityStatePin ? lib.cityStatePin.split(',')[0] : undefined,
                    })),
                    { value: '__custom__', label: '➕ Other / Custom Library...' },
                  ]}
                  value={selectedLibraryOption}
                  onChange={handleLibraryChange}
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
                <label className="block font-semibold text-primary mb-1">
                  Custom Library Name *
                </label>
                <input maxLength={100}
                  type="text"
                  required
                  placeholder="e.g. Apex Knowledge Lounge"
                  value={tenant}
                  onChange={(e) => setTenant(e.target.value)}
                  data-testid="superadmin-billing-create-invoice-custom-tenant-input"
                  className="w-full rounded-xl border border-border bg-input px-3 py-2 text-primary focus:border-primary focus:outline-none"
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
                onClick={onClose}
                className="rounded-xl border border-border bg-input px-4 py-2 font-semibold text-secondary hover:text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-all cursor-pointer"
              >
                <Check size={14} />
                <span>Generate Tax Invoice</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    );

    return createPortal(modalContent, document.body);
  }
