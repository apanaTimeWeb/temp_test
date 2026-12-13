'use client';

import { useState, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import { X, MessageSquare, ExternalLink } from 'lucide-react';
import type { SuperadminSubscriptionRecord } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/types/SuperadminSubscriptionsActiveSubscribersTypes';

export interface SuperadminSubscriptionsBulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscribers: readonly SuperadminSubscriptionRecord[];
}

const PRESET_TEMPLATES = [
  {
    id: 'renewal_notice',
    title: 'Renewal Reminder',
    text: 'Hello {tenant}, reminder from Smart Library SaaS: your {plan} subscription status is currently "{status}". Please review your account to keep library branches operational. — SaaS Administration',
  },
  {
    id: 'payment_alert',
    title: 'Payment / Dues Alert',
    text: 'Urgent: Hello {tenant}, your software subscription for {plan} plan (MRR ₹{mrr}) is {status}. Kindly clear pending dues to avoid automated service suspension. — Smart Library Billing',
  },
  {
    id: 'platform_update',
    title: 'Platform Feature Update',
    text: 'Hello {tenant}, we have released new features and optimizations for your library branch management portal. Login to explore! — Smart Library SaaS',
  },
];

export default function SuperadminSubscriptionsBulkWhatsAppModal({
  isOpen,
  onClose,
  subscribers,
}: SuperadminSubscriptionsBulkWhatsAppModalProps) {
  const [template, setTemplate] = useState(PRESET_TEMPLATES[0].text);
  const [openedIds, setOpenedIds] = useState<Set<string>>(new Set());

  const progressPercent = useMemo(() => {
    if (subscribers.length === 0) return 0;
    return Math.round((openedIds.size / subscribers.length) * 100);
  }, [openedIds.size, subscribers.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sanitizePhone = (rawPhone?: string): string | null => {
    if (!rawPhone?.trim()) return null;
    let digits = rawPhone.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    return digits || null;
  };

  const handleOpenChat = (sub: SuperadminSubscriptionRecord) => {
    const phone = sanitizePhone(sub.phone);
    if (!phone) {
      toast.error(`No valid phone number on file for ${sub.tenant || 'subscriber'}.`);
      return;
    }
    const personalized = template
      .replace(/\{tenant\}/gi, sub.tenant || 'Library Partner')
      .replace(/\{plan\}/gi, sub.plan || 'Plan')
      .replace(/\{status\}/gi, sub.status || 'Active')
      .replace(/\{mrr\}/gi, String(sub.mrr || 0));
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(personalized)}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.opener = null;
    }
    setOpenedIds((prev) => new Set(prev).add(sub.id));
  };

  const handleOpenNextPending = () => {
    const nextPending = subscribers.find((s) => !openedIds.has(s.id));
    if (nextPending) {
      handleOpenChat(nextPending);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-subscribers-bulk-whatsapp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-card shadow-dialog overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-surface">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-success-bg text-success-text border border-success/30">
              <MessageSquare size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 id="superadmin-subscribers-bulk-whatsapp-title" className="text-base font-bold text-text-primary truncate">
                SuperAdmin Broadcast to Subscribers
              </h2>
              <p className="text-xs text-text-secondary">
                Contact filtered library tenants ({subscribers.length} subscriber{subscribers.length === 1 ? '' : 's'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close WhatsApp dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs sm:text-sm">
          {/* Template Selection */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wider">
              Select Message Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {PRESET_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.text)}
                  className={`rounded-xl border p-2.5 text-left motion-safe:transition-all cursor-pointer ${
                    template === t.text
                      ? 'border-success/50 bg-success-bg text-success-text font-semibold shadow-sm'
                      : 'border-border bg-surface text-text-secondary hover:text-text-primary hover:border-border-focus'
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{t.title}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Message Textarea */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label htmlFor="superadmin-subscribers-msg-editor" className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Message Content
              </label>
              <span className="text-xs text-text-secondary">
                Variables: <code className="text-primary-text">{"{tenant}"}</code>, <code className="text-primary-text">{"{plan}"}</code>, <code className="text-primary-text">{"{status}"}</code>, <code className="text-primary-text">{"{mrr}"}</code>
              </span>
            </div>
            <textarea maxLength={1000}
              id="superadmin-subscribers-msg-editor"
              rows={4}
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="w-full rounded-xl border border-border bg-input p-3 text-xs text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-focus-ring motion-safe:transition-colors"
              placeholder="Type your WhatsApp notification message here..."
            />
          </div>

          {/* Progress bar */}
          <div className="rounded-xl border border-border bg-surface p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-text-secondary">Dispatch Progress</span>
              <span className="text-success-text font-bold">{openedIds.size} of {subscribers.length} contacted ({progressPercent}%)</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-card">
              <div
                className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(progressPercent)))} bg-success motion-safe:transition-all motion-safe:duration-300 rounded-full`}
              />
            </div>
          </div>

          {/* Recipient list */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Subscribers Queue ({subscribers.length})
              </span>
              <button
                type="button"
                onClick={handleOpenNextPending}
                disabled={openedIds.size >= subscribers.length}
                className="inline-flex items-center gap-1.5 rounded-lg border border-success/40 bg-success-bg px-3 py-1 text-xs font-semibold text-success-text hover:bg-success/20 motion-safe:transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Launch Next Uncontacted</span>
                <ExternalLink size={12} />
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
              {subscribers.map((sub) => {
                const isSent = openedIds.has(sub.id);
                return (
                  <div
                    key={sub.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border motion-safe:transition-all ${
                      isSent
                        ? 'border-success/30 bg-success-bg text-text-secondary'
                        : 'border-border bg-surface hover:border-border-focus text-text-primary'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-xs font-semibold truncate text-text-primary">{sub.tenant}</p>
                          <span className="text-xs px-1.5 py-0.5 rounded-md bg-primary-subtle text-primary-text border border-border font-medium">
                            {sub.plan}
                          </span>
                          <span className={`text-xs px-1.5 py-0.5 rounded-md font-semibold ${
                            sub.status === 'Paid'
                              ? 'bg-success-bg text-success-text border border-success/30'
                              : sub.status === 'Due Soon'
                              ? 'bg-warning-bg text-warning-text border border-warning/30'
                              : 'bg-danger-bg text-danger-text border border-danger/30'
                          }`}>
                            {sub.status}
                          </span>
                        </div>
                        <p className="text-xs text-text-secondary truncate">
                          {sub.billingContact || sub.email || 'Contact'} • MRR: ₹{(sub.mrr || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenChat(sub)}
                      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                        isSent
                          ? 'bg-success-bg text-success-text border border-success/40'
                          : 'bg-card hover:bg-success hover:text-on-primary text-text-primary border border-border'
                      }`}
                    >
                      <MessageSquare size={12} />
                      <span>{isSent ? 'Re-open' : 'Open WhatsApp'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-3.5 bg-surface">
          <p className="text-xs text-text-secondary">
            Click-to-chat opens WhatsApp Web directly without paid 3rd-party API gateways.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
