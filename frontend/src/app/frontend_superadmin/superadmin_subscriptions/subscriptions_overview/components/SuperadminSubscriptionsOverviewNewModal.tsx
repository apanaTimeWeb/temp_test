'use client';

import { useState } from 'react';
import { PlusCircle, X, Check } from 'lucide-react';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox/SearchableCombobox';

interface SuperadminSubscriptionsOverviewNewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (record: SuperadminSubscriptionRecord) => void;
}

export default function SuperadminSubscriptionsOverviewNewModal({
  isOpen,
  onClose,
  onCreate,
}: SuperadminSubscriptionsOverviewNewModalProps) {
  const [tenantName, setTenantName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [selectedPlan, setSelectedPlan] = useState('Professional');
  const [cycle, setCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [isTrial, setIsTrial] = useState(false);
  const [customPrice, setCustomPrice] = useState(2999);
  const [couponCode, setCouponCode] = useState('');
  const [branchesCount, setBranchesCount] = useState(3);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantName.trim()) return;

    const discount = couponCode.toUpperCase() === 'LAUNCH50' ? 50 : 0;
    const finalMrr = isTrial ? 0 : Math.round(customPrice * (1 - discount / 100));

    const newSub: SuperadminSubscriptionRecord = {
      id: `sub-${Date.now()}`,
      tenant: tenantName.trim(),
      plan: selectedPlan,
      cycle,
      mrr: finalMrr,
      status: isTrial ? 'Trial' : 'Active',
      startDate: new Date().toISOString().split('T')[0],
      renewalDate: new Date(Date.now() + (isTrial ? 14 : cycle === 'Yearly' ? 365 : 30) * 86400000).toISOString().split('T')[0],
      gracePeriodDays: 7,
      autoRenewal: !isTrial,
      discountPercent: discount,
      branchesCount,
      email: adminEmail.trim() || 'admin@library.org',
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-indigo-500/30 bg-card p-5 sm:p-6 shadow-2xl space-y-4"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-indigo-500/20">
          <div className="flex items-center gap-2">
            <PlusCircle size={20} className="text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base sm:text-lg font-bold text-text-primary">Provision SaaS Subscription</h2>
          </div>
          <button type="button" onClick={onClose} className="text-text-secondary hover:text-text-primary p-1">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
              Library / Organization Name *
            </label>
            <input maxLength={100}
              type="text"
              required
              placeholder="e.g. Apex Central Library"
              value={tenantName}
              onChange={(e) => setTenantName(e.target.value)}
              className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-2 text-text-primary focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
              Admin Billing Email *
            </label>
            <input maxLength={254}
              type="email"
              required
              placeholder="e.g. billing@apexlib.org"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-2 text-text-primary focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Select SaaS Plan</label>
              <SearchableCombobox
                options={[
                  { value: 'Free Tier', label: 'Free Community Tier (₹0/mo)' },
                  { value: 'Starter', label: 'Starter (1 Branch · ₹999/mo)' },
                  { value: 'Professional', label: 'Professional (3 Branches · ₹2,999/mo)' },
                  { value: 'Enterprise', label: 'Enterprise (10 Branches · ₹4,999/mo)' },
                ]}
                value={selectedPlan}
                onChange={(val) => {
                  setSelectedPlan(val);
                  if (val === 'Free Tier') { setCustomPrice(0); setBranchesCount(1); }
                  if (val === 'Starter') { setCustomPrice(999); setBranchesCount(1); }
                  if (val === 'Professional') { setCustomPrice(2999); setBranchesCount(3); }
                  if (val === 'Enterprise') { setCustomPrice(4999); setBranchesCount(10); }
                }}
                placeholder="Select SaaS Plan..."
                searchPlaceholder="Search plan..."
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
                className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-2 text-text-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Billing Cadence</label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value as 'Monthly' | 'Yearly')}
                className="w-full rounded-xl border border-indigo-500/25 bg-input px-3 py-2 text-text-primary"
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
                className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-2 text-text-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Coupon / Promo Code</label>
              <input maxLength={30}
                type="text"
                placeholder="e.g. LAUNCH50"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-2 text-text-primary uppercase"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTrial}
                  onChange={(e) => setIsTrial(e.target.checked)}
                  className="rounded text-indigo-600 h-4 w-4"
                />
                <span className="font-semibold text-amber-700 dark:text-amber-300">Start with 14-Day Free Trial</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-indigo-500/20">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border/80 bg-card/80 px-4 py-2 font-semibold text-text-primary hover:bg-surface-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-5 py-2 font-semibold text-white shadow-md active:scale-95"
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