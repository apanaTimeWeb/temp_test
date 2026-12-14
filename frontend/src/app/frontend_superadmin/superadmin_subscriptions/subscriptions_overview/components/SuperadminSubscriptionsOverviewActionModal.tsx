'use client';

import { Package, X, ShieldAlert, Check, Calendar, PlayCircle, PauseCircle, XCircle, Gift } from 'lucide-react';
import type { SuperadminSubscriptionRecord, SuperadminSubscriptionPaymentStatus } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { useSuperadminSubscriptionsOverviewActionModal } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/hooks/useSuperadminSubscriptionsOverviewActionModal';

interface SuperadminSubscriptionsOverviewActionModalProps {
  subscription: SuperadminSubscriptionRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: SuperadminSubscriptionRecord) => void;
}

export default function SuperadminSubscriptionsOverviewActionModal({
  subscription,
  isOpen,
  onClose,
  onSave,
}: SuperadminSubscriptionsOverviewActionModalProps) {
  const {
    selectedPlan,
    setSelectedPlan,
    status,
    setStatus,
    cycle,
    setCycle,
    autoRenewal,
    setAutoRenewal,
    gracePeriodDays,
    setGracePeriodDays,
    customPrice,
    setCustomPrice,
    discountPercent,
    setDiscountPercent,
    renewalDate,
    setRenewalDate,
    planCatalog,
    handleExtendDays,
    handleSubmit,
  } = useSuperadminSubscriptionsOverviewActionModal({ subscription, isOpen, onSave });

  if (!isOpen || !subscription) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-3.5 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Package size={20} className="text-primary-text" />
            <div>
              <h2 className="text-base font-bold text-text-primary">Manage Tenant Subscription</h2>
              <p className="text-xs text-primary-text font-medium">{subscription.tenant}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-text-secondary hover:text-text-primary p-1">
            <X size={18} />
          </button>
        </div>

        {/* Quick Lifecycle Action Triggers */}
        <div className="p-2.5 rounded-xl border border-border bg-surface space-y-1.5">
          <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">Quick Lifecycle Controls</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => { setStatus('Active'); setAutoRenewal(true); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-success bg-success-bg text-success-text hover:bg-surface-hover font-semibold cursor-pointer"
            >
              <PlayCircle size={12} /> Activate
            </button>
            <button
              type="button"
              onClick={() => { setStatus('Suspended'); setAutoRenewal(false); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-warning bg-warning-bg text-warning-text hover:bg-surface-hover font-semibold cursor-pointer"
            >
              <PauseCircle size={12} /> Pause
            </button>
            <button
              type="button"
              onClick={() => { setStatus('Cancelled'); setAutoRenewal(false); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-danger bg-danger-bg text-danger-text hover:bg-surface-hover font-semibold cursor-pointer"
            >
              <XCircle size={12} /> Cancel
            </button>
            <button
              type="button"
              onClick={() => { setCustomPrice(0); setDiscountPercent(100); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-border bg-purple-bg text-purple-text hover:bg-surface-hover font-semibold cursor-pointer"
            >
              <Gift size={12} /> Free Tier
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {/* Plan Selection (Upgrade/Downgrade) */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
              Subscription Plan (Upgrade / Downgrade)
            </label>
            <select
              value={selectedPlan}
              onChange={(e) => {
                setSelectedPlan(e.target.value);
                const found = planCatalog.find((p) => p.name === e.target.value);
                if (found) setCustomPrice(found.price);
              }}
              className="w-full rounded-xl border border-border bg-input px-3 py-1.5 text-text-primary"
            >
              {selectedPlan && !planCatalog.some((p) => p.name === selectedPlan) && (
                <option value={selectedPlan}>{selectedPlan}</option>
              )}
              {planCatalog.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} (₹{p.price.toLocaleString('en-IN')}/mo)
                </option>
              ))}
            </select>
          </div>

          {/* Subscription Status Lifecycle */}
          <div>
            <label className="block font-semibold uppercase tracking-wider text-text-primary mb-1">
              Lifecycle Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SuperadminSubscriptionPaymentStatus)}
              className="w-full rounded-xl border border-border bg-input px-3 py-1.5 text-text-primary"
            >
              <option value="Active">Active (Operational & Billed)</option>
              <option value="Trial">Trial Account</option>
              <option value="Grace Period">Grace Period (Safety Buffer)</option>
              <option value="Past Due">Past Due (Payment Overdue / Dunning)</option>
              <option value="Suspended">Suspended / Paused (Read-Only Mode)</option>
              <option value="Cancelled">Cancelled (End of Term)</option>
              <option value="Expired">Expired</option>
            </select>
          </div>

          {/* Extend Subscription & Renewal Date */}
          <div className="p-2.5 rounded-xl border border-border bg-surface space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-text-primary flex items-center gap-1">
                <Calendar size={13} className="text-primary-text" /> Extend Subscription / Renewal Date
              </label>
              <span className="text-xs text-text-secondary">Current: {renewalDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <input maxLength={100}
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
                className="flex-1 rounded-xl border border-border bg-surface px-2.5 py-1 text-text-primary text-xs"
              />
              <div className="flex items-center gap-1">
                {[15, 30, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleExtendDays(d)}
                    className="px-2 py-1 rounded-lg border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover font-mono text-xs cursor-pointer"
                  >
                    +{d}d
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing & Billing Cadence */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Billing Cadence</label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value as 'Monthly' | 'Yearly')}
                className="w-full rounded-xl border border-border bg-input px-3 py-1.5 text-text-primary"
              >
                <option value="Monthly">Monthly Recurring</option>
                <option value="Yearly">Yearly (Annual Pre-paid)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-text-primary mb-1">Custom Price (₹/mo)</label>
              <input type="number" min={0} value={customPrice}
                onChange={(e) => setCustomPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-border bg-surface px-3 py-1.5 text-text-primary font-mono"
              />
            </div>
          </div>

          {/* Grace Period & Discount Settings */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Grace Period (Days)</label>
              <input type="number" min={0} max={60} value={gracePeriodDays} onChange={(e) => setGracePeriodDays(Number(e.target.value))} className="w-full rounded-xl border border-border bg-surface px-3 py-1.5 text-text-primary" />
            </div>
            <div>
              <label className="block font-semibold text-text-primary mb-1">Coupon Discount (%)</label>
              <input type="number" min={0} max={100} value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} className="w-full rounded-xl border border-border bg-surface px-3 py-1.5 text-text-primary" />
            </div>
          </div>

          {/* Auto Renewal Toggle */}
          <label className="flex items-center gap-2 p-2 rounded-xl bg-surface border border-border cursor-pointer">
            <input type="checkbox" checked={autoRenewal} onChange={(e) => setAutoRenewal(e.target.checked)} className="rounded accent-primary h-4 w-4" />
            <div>
              <span className="font-semibold text-text-primary">Enable Auto-Renewal</span>
              <p className="text-xs text-text-secondary">Automatically charges saved payment method on renewal date</p>
            </div>
          </label>

          {/* Safety Rule Banner */}
          <div className="p-2 rounded-xl border border-success bg-success-bg text-success-text text-xs flex items-start gap-1.5">
            <ShieldAlert size={14} className="text-success-text shrink-0 mt-0.5" />
            <span>
              <strong>Zero Data Loss Policy:</strong> If suspended or cancelled, data is never deleted. Tenant enters read-only mode with data export permanently active.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
            <button type="button" onClick={onClose} className="rounded-xl border border-border bg-card px-4 py-1.5 font-semibold text-text-primary hover:bg-surface-hover">
              Cancel
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-hover px-4 py-1.5 font-semibold text-on-primary shadow-card active:scale-95">
              <Check size={14} />
              <span>Apply Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}