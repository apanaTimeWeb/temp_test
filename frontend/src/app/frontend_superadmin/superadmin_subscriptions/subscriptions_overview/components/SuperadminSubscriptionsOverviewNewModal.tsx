'use client';

import { useEffect, useState } from 'react';
import { PlusCircle, X, Check } from 'lucide-react';
import { validateSubscriptionPromotion } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import type { SubscriptionOverviewPromotionQuoteDto } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminSubscriptionsOverviewNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (record: SuperadminSubscriptionRecord) => void;
  planCatalog?: Array<{ name: string; price: number; branches: number }>;
  plansLoading?: boolean;
}

export default function SuperadminSubscriptionsOverviewNewModal({
  isOpen,
  onClose,
  onCreate,
  planCatalog = [],
  plansLoading = false,
}: SuperadminSubscriptionsOverviewNewModalProps) {
  const [tenantName, setTenantName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [selectedPlan, setSelectedPlan] = useState('');
  const [cycle, setCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [isTrial, setIsTrial] = useState(false);
  const [customPrice, setCustomPrice] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<SubscriptionOverviewPromotionQuoteDto | null>(null);
  const [promoStatus, setPromoStatus] = useState<'idle' | 'applying' | 'applied' | 'invalid'>('idle');
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [branchesCount, setBranchesCount] = useState(1);
  const [tenantError, setTenantError] = useState('');
  const [emailError, setEmailError] = useState('');

  useEffect(() => {
    if (!isOpen || planCatalog.length === 0) return;
    setSelectedPlan((prev) => prev || planCatalog[0].name);
    setCustomPrice((prev) => (prev > 0 ? prev : planCatalog[0].price));
    setBranchesCount((prev) => (prev > 1 ? prev : planCatalog[0].branches));
  }, [isOpen, planCatalog]);

  if (!isOpen) return null;

  const basePrice = Math.max(0, Number(customPrice) || 0);
  const computedPromoDiscount = !appliedPromo || basePrice <= 0
    ? 0
    : appliedPromo.discountKind === 'PERCENT'
      ? Math.min(basePrice, Math.round((basePrice * (appliedPromo.discountPercent ?? 0)) / 100))
      : Math.min(basePrice, Math.round(Number(appliedPromo.discountAmountMinor ?? '0') / 100));
  const effectivePercent = !appliedPromo
    ? 0
    : appliedPromo.discountKind === 'PERCENT'
      ? (appliedPromo.discountPercent ?? 0)
      : basePrice > 0
        ? Math.round((computedPromoDiscount / basePrice) * 10000) / 100
        : 0;
  const previewFinalMrr = isTrial ? 0 : Math.max(0, Math.round(basePrice - computedPromoDiscount));

  const handleApplyPromo = async () => {
    const normalized = couponCode.trim().toUpperCase();
    if (!normalized) {
      setAppliedPromo(null);
      setPromoStatus('idle');
      setPromoMessage(null);
      return;
    }
    setPromoStatus('applying');
    setPromoMessage(null);
    const res = await validateSubscriptionPromotion(normalized, basePrice);
    if (!res.success) {
      setAppliedPromo(null);
      setPromoStatus('invalid');
      setPromoMessage(res.message || 'Invalid or expired promo code.');
      return;
    }
    setAppliedPromo(res.data);
    setCouponCode(res.data.code);
    setPromoStatus('applied');
    setPromoMessage(
      `Promo ${res.data.code} applied (-₹${res.data.computedDiscountRupees.toLocaleString('en-IN')}, Net MRR ₹${res.data.finalAmountRupees.toLocaleString('en-IN')})`,
    );
  };

  const handleClearPromo = () => {
    setAppliedPromo(null);
    setCouponCode('');
    setPromoStatus('idle');
    setPromoMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantName.trim()) {
      setTenantError('Please enter Library / Organization Name.');
      return;
    }
    if (!adminEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail.trim())) {
      setEmailError('Please enter a valid Admin Billing Email.');
      return;
    }

    const normalizedCoupon = appliedPromo?.code || (couponCode.trim() ? couponCode.trim().toUpperCase() : undefined);
    const finalMrr = previewFinalMrr;

    const newSub: SuperadminSubscriptionRecord = {
      id: `sub-${Date.now()}`,
      tenant: tenantName.trim(),
      plan: selectedPlan,
      cycle,
      customPrice: basePrice,
      mrr: finalMrr,
      status: isTrial ? 'Trial' : 'Active',
      startDate: new Date().toISOString().split('T')[0],
      renewalDate: new Date(Date.now() + (isTrial ? 14 : cycle === 'Yearly' ? 365 : 30) * 86400000).toISOString().split('T')[0],
      gracePeriodDays: 7,
      autoRenewal: !isTrial,
      discountPercent: effectivePercent,
      couponCode: normalizedCoupon,
      branchesCount,
      email: adminEmail.trim(),
      history: [
        {
          id: `h-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          action: isTrial ? 'Trial Provisioned' : 'SaaS Subscription Initialized',
          note: `Plan: ${selectedPlan}, Branches: ${branchesCount}, MRR: ₹${finalMrr}`,
          actor: 'SuperAdmin',
        },
      ],
    };

    onCreate(newSub);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <PlusCircle size={20} className="text-primary-text" />
            <h2 className="text-base sm:text-lg font-bold text-text-primary">Provision SaaS Subscription</h2>
          </div>
          <button type="button" onClick={onClose} className="text-text-secondary hover:text-text-primary p-1">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
          <div>
            <label htmlFor="new-sub-tenant-name" className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
              Library / Organization Name *
            </label>
            <input id="new-sub-tenant-name" maxLength={100}
              type="text"
              required
              placeholder="e.g. Apex Central Library"
              value={tenantName}
              aria-invalid={Boolean(tenantError)}
              aria-describedby={tenantError ? 'new-sub-tenant-name-error' : undefined}
              onChange={(e) => { setTenantName(e.target.value); if (tenantError) setTenantError(''); }}
              className={`w-full rounded-xl border bg-surface px-3 py-2 text-text-primary ${tenantError ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'}`}
            />
            {tenantError && <p id="new-sub-tenant-name-error" role="alert" className="text-danger-text text-xs mt-1">{tenantError}</p>}
          </div>

          <div>
            <label htmlFor="new-sub-admin-email" className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
              Admin Billing Email *
            </label>
            <input id="new-sub-admin-email" maxLength={254}
              type="email"
              required
              placeholder="e.g. billing@apexlib.org"
              value={adminEmail}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? 'new-sub-admin-email-error' : undefined}
              onChange={(e) => { setEmailError(''); setAdminEmail(e.target.value); }}
              className={`w-full rounded-xl border bg-surface px-3 py-2 text-text-primary ${emailError ? 'border-danger focus:border-danger' : 'border-border focus:border-border-focus'}`}
            />
            {emailError && <p id="new-sub-admin-email-error" role="alert" className="text-danger-text text-xs mt-1">{emailError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Select SaaS Plan</label>
              <SearchableCombobox
                options={planCatalog.map<ComboboxOption>((p) => ({
                  value: p.name,
                  label: `${p.name} (${p.branches} ${p.branches === 1 ? 'Branch' : 'Branches'} · ₹${p.price.toLocaleString('en-IN')}/mo)`,
                }))}
                value={selectedPlan}
                onChange={(val) => {
                  setSelectedPlan(val);
                  const found = planCatalog.find((p) => p.name === val);
                  if (found) {
                    setCustomPrice(found.price);
                    setBranchesCount(found.branches);
                  }
                }}
                placeholder={plansLoading ? 'Loading SaaS plans...' : planCatalog.length === 0 ? 'No SaaS plans found' : 'Select SaaS Plan...'}
                searchPlaceholder="Search plan..."
                disabled={plansLoading}
                clearable={false}
                countLabel="plans"
              />
            </div>
            <div>
              <label className="block font-semibold text-text-primary mb-1">Allowed Branches</label>
              <input
                type="number"
                min={1}
                value={branchesCount}
                onChange={(e) => setBranchesCount(Number(e.target.value))}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-text-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Billing Cadence</label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value as 'Monthly' | 'Yearly')}
                className="w-full rounded-xl border border-border bg-input px-3 py-2 text-text-primary"
              >
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly (Save ~17%)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-text-primary mb-1">Monthly Price (₹)</label>
              <input
                type="number"
                min={0}
                value={customPrice}
                onChange={(e) => setCustomPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-text-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Coupon / Promo Code</label>
              <div className="flex items-center gap-2">
                <input
                  maxLength={40}
                  type="text"
                  placeholder="e.g. E2EPROMO"
                  value={couponCode}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCouponCode(next);
                    if (appliedPromo && next.trim().toUpperCase() !== appliedPromo.code) {
                      setAppliedPromo(null);
                      setPromoStatus('idle');
                      setPromoMessage(null);
                    } else if (!next.trim() && promoStatus === 'invalid') {
                      setPromoStatus('idle');
                      setPromoMessage(null);
                    }
                  }}
                  className="w-full min-w-0 rounded-xl border border-border bg-surface px-3 py-2 text-text-primary uppercase"
                />
                <button
                  type="button"
                  onClick={() => void handleApplyPromo()}
                  disabled={promoStatus === 'applying' || !couponCode.trim()}
                  className="shrink-0 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/15 disabled:opacity-50"
                >
                  {promoStatus === 'applying' ? '...' : appliedPromo ? 'Re-apply' : 'Apply'}
                </button>
                {appliedPromo && (
                  <button
                    type="button"
                    onClick={handleClearPromo}
                    className="shrink-0 rounded-xl border border-border bg-surface px-2.5 py-2 text-xs font-semibold text-text-secondary hover:text-danger"
                  >
                    Remove
                  </button>
                )}
              </div>
              {promoMessage && (
                <p
                  role="status"
                  className={`mt-1 text-xs font-medium ${promoStatus === 'applied' ? 'text-success-text' : promoStatus === 'invalid' ? 'text-danger-text' : 'text-text-secondary'}`}
                >
                  {promoMessage}
                </p>
              )}
            </div>
            <div className="flex items-center pt-2 sm:pt-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTrial}
                  onChange={(e) => setIsTrial(e.target.checked)}
                  className="rounded accent-primary h-4 w-4"
                />
                <span className="font-semibold text-warning-text">Start with 14-Day Free Trial</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border bg-card px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-5 py-2 font-semibold text-on-primary shadow-card active:scale-95"
            >
              <Check size={14} />
              <span>Create Subscription</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}