'use client';

import { useState, useEffect } from 'react';
import { Package, X, ShieldAlert, Check, Calendar, PlayCircle, PauseCircle, XCircle, Gift } from 'lucide-react';
import type { SuperadminSubscriptionRecord, SuperadminSubscriptionPaymentStatus } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/types/SuperadminSubscriptionsOverviewTypes';
import { fetchSubscriptionPlansCatalog } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/api/superadmin_subscriptions_overview.api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';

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
  const [selectedPlan, setSelectedPlan] = useState('Professional');
  const [status, setStatus] = useState<SuperadminSubscriptionPaymentStatus>('Active');
  const [cycle, setCycle] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [autoRenewal, setAutoRenewal] = useState(true);
  const [gracePeriodDays, setGracePeriodDays] = useState(7);
  const [customPrice, setCustomPrice] = useState(2999);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [renewalDate, setRenewalDate] = useState('2026-12-01');
  const [planCatalog, setPlanCatalog] = useState<Array<{ name: string; price: number }>>([]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    void fetchSubscriptionPlansCatalog()
      .then((res) => {
        if (!active) return;
        const raw = extractSuperadminArray(res) ?? [];
        const mapped = raw
          .map((item) => {
            const rec = (item ?? {}) as Record<string, unknown>;
            const name = String(rec.name ?? rec.planName ?? rec.title ?? '').trim();
            if (!name) return null;
            const price =
              typeof rec.monthlyPriceMinor === 'number'
                ? Math.round(rec.monthlyPriceMinor / 100)
                : Number(rec.monthlyPrice ?? rec.price ?? 0);
            return { name, price: Number.isFinite(price) ? price : 0 };
          })
          .filter((p): p is { name: string; price: number } => p !== null);
        setPlanCatalog(mapped);
      })
      .catch(() => {
        if (active) setPlanCatalog([]);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (subscription) {
      setSelectedPlan(subscription.plan);
      setStatus(subscription.status);
      setCycle(subscription.cycle);
      setAutoRenewal(subscription.autoRenewal ?? true);
      setGracePeriodDays(subscription.gracePeriodDays ?? 7);
      setCustomPrice(subscription.customPrice ?? subscription.mrr);
      setDiscountPercent(subscription.discountPercent ?? 0);
      setRenewalDate(subscription.renewalDate || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    }
  }, [subscription]);

  if (!isOpen || !subscription) return null;

  const handleExtendDays = (days: number) => {
    const base = new Date(renewalDate || Date.now());
    base.setDate(base.getDate() + days);
    setRenewalDate(base.toISOString().split('T')[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isUp = selectedPlan === 'Enterprise' && subscription.plan !== 'Enterprise';
    const isDown = selectedPlan === 'Starter' && subscription.plan !== 'Starter';
    const actionLabel = isUp ? 'Plan Upgraded' : isDown ? 'Plan Downgraded' : status !== subscription.status ? `Status Changed to ${status}` : 'Manual Adjustment';

    const updated: SuperadminSubscriptionRecord = {
      ...subscription,
      plan: selectedPlan,
      status,
      cycle,
      mrr: Number(customPrice),
      autoRenewal,
      gracePeriodDays: Number(gracePeriodDays),
      discountPercent: Number(discountPercent),
      customPrice: Number(customPrice),
      renewalDate,
      history: [
        ...(subscription.history || []),
        {
          id: `h-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          action: `${actionLabel} (${selectedPlan})`,
          note: `Status: ${status}, Renewal: ${renewalDate}, MRR: ₹${customPrice}, Discount: ${discountPercent}%, Grace: ${gracePeriodDays}d`,
          actor: 'SuperAdmin',
        },
      ],
    };
    onSave(updated);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border border-indigo-500/30 bg-card p-5 sm:p-6 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2.5 border-b border-indigo-500/20">
          <div className="flex items-center gap-2">
            <Package size={20} className="text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-bold text-text-primary">Manage Tenant Subscription</h2>
              <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">{subscription.tenant}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-text-secondary hover:text-text-primary p-1">
            <X size={18} />
          </button>
        </div>

        {/* Quick Lifecycle Action Triggers */}
        <div className="p-2.5 rounded-xl border border-indigo-500/20 bg-surface space-y-1.5">
          <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">Quick Lifecycle Controls</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => { setStatus('Active'); setAutoRenewal(true); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 font-semibold cursor-pointer"
            >
              <PlayCircle size={12} /> Activate
            </button>
            <button
              type="button"
              onClick={() => { setStatus('Suspended'); setAutoRenewal(false); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 font-semibold cursor-pointer"
            >
              <PauseCircle size={12} /> Pause
            </button>
            <button
              type="button"
              onClick={() => { setStatus('Cancelled'); setAutoRenewal(false); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 font-semibold cursor-pointer"
            >
              <XCircle size={12} /> Cancel
            </button>
            <button
              type="button"
              onClick={() => { setCustomPrice(0); setDiscountPercent(100); }}
              className="inline-flex items-center justify-center gap-1 py-1 px-2 rounded-lg border border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 font-semibold cursor-pointer"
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
              className="w-full rounded-xl border border-indigo-500/25 bg-input px-3 py-1.5 text-text-primary"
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
              className="w-full rounded-xl border border-indigo-500/25 bg-input px-3 py-1.5 text-text-primary"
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
          <div className="p-2.5 rounded-xl border border-indigo-500/20 bg-surface space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-text-primary flex items-center gap-1">
                <Calendar size={13} className="text-indigo-600 dark:text-indigo-400" /> Extend Subscription / Renewal Date
              </label>
              <span className="text-xs text-text-secondary">Current: {renewalDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <input maxLength={100}
                type="date"
                value={renewalDate}
                onChange={(e) => setRenewalDate(e.target.value)}
                className="flex-1 rounded-xl border border-indigo-500/25 bg-surface px-2.5 py-1 text-text-primary text-xs"
              />
              <div className="flex items-center gap-1">
                {[15, 30, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleExtendDays(d)}
                    className="px-2 py-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 font-mono text-xs cursor-pointer"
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
                className="w-full rounded-xl border border-indigo-500/25 bg-input px-3 py-1.5 text-text-primary"
              >
                <option value="Monthly">Monthly Recurring</option>
                <option value="Yearly">Yearly (Annual Pre-paid)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-text-primary mb-1">Custom Price (₹/mo)</label>
              <input type="number" min={0} value={customPrice}
                onChange={(e) => setCustomPrice(Number(e.target.value))}
                className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-1.5 text-text-primary font-mono"
              />
            </div>
          </div>

          {/* Grace Period & Discount Settings */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-text-primary mb-1">Grace Period (Days)</label>
              <input type="number" min={0} max={60} value={gracePeriodDays} onChange={(e) => setGracePeriodDays(Number(e.target.value))} className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-1.5 text-text-primary" />
            </div>
            <div>
              <label className="block font-semibold text-text-primary mb-1">Coupon Discount (%)</label>
              <input type="number" min={0} max={100} value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} className="w-full rounded-xl border border-indigo-500/25 bg-surface px-3 py-1.5 text-text-primary" />
            </div>
          </div>

          {/* Auto Renewal Toggle */}
          <label className="flex items-center gap-2 p-2 rounded-xl bg-surface border border-border/40 cursor-pointer">
            <input type="checkbox" checked={autoRenewal} onChange={(e) => setAutoRenewal(e.target.checked)} className="rounded text-indigo-600 h-4 w-4" />
            <div>
              <span className="font-semibold text-text-primary">Enable Auto-Renewal</span>
              <p className="text-xs text-text-secondary">Automatically charges saved payment method on renewal date</p>
            </div>
          </label>

          {/* Safety Rule Banner */}
          <div className="p-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-1.5">
            <ShieldAlert size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Zero Data Loss Policy:</strong> If suspended or cancelled, data is never deleted. Tenant enters read-only mode with data export permanently active.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-indigo-500/20">
            <button type="button" onClick={onClose} className="rounded-xl border border-border/80 bg-card/80 px-4 py-1.5 font-semibold text-text-primary hover:bg-surface-hover">
              Cancel
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-4 py-1.5 font-semibold text-white shadow-md active:scale-95">
              <Check size={14} />
              <span>Apply Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}