'use client';
// RESPONSIBILITY: Accessible bulk SMS / Email subscription dispatch modal wired to POST /api/v1/manager/finance/subscriptions/bulk-notify.

import {
  dispatchManagerSubscriptionsBulkNotify,
  type ManagerSubscriptionsBulkNotifyResult,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { createIdempotencyKey } from '@/lib/api';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { StatusCodes } from 'http-status-codes';
import { Mail, Send, Smartphone, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface BulkNotifySubscriptionItem {
  id: string | number;
  studentName: string;
}

interface ManagerFinanceSubscriptionsBulkNotifyModalProps {
  isOpen: boolean;
  channel: 'SMS' | 'EMAIL';
  subscriptions: BulkNotifySubscriptionItem[];
  onClose: () => void;
  onDispatched: (result: ManagerSubscriptionsBulkNotifyResult) => void;
}

export function ManagerFinanceSubscriptionsBulkNotifyModal({
  isOpen,
  channel,
  subscriptions,
  onClose,
  onDispatched,
}: ManagerFinanceSubscriptionsBulkNotifyModalProps) {
  const tManagerUi = useTranslations('manager.manager_subscriptions.ui');
  const idempKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const titleId = useId();
  const subjectId = useId();
  const messageId = useId();

  const [subject, setSubject] = useState(
    channel === 'EMAIL' ? 'Library Subscription Statement' : 'Library Subscription Alert',
  );
  const [message, setMessage] = useState(
    'Dear member, please check your active library subscription status and upcoming renewal schedule at the front desk.',
  );
  const [isSending, setIsSending] = useState(false);

  const subscriptionIds = useMemo(
    () => subscriptions.map((s) => String(s.id)).filter((id) => UUID_RE.test(id)),
    [subscriptions],
  );

  useModalScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEmail = channel === 'EMAIL';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subscriptionIds.length === 0) {
      toast.error(tManagerUi('bulk_notify_toast_empty'), { id: 'subs-bulk-notify-empty' });
      return;
    }
    const payload = {
      channel,
      subscriptionIds: subscriptionIds.slice(0, 200),
      subject: subject.trim() || undefined,
      message: message.trim() || undefined,
    };
    const fp = JSON.stringify(payload);
    if (idempKeyRef.current?.fp !== fp) idempKeyRef.current = { fp, key: createIdempotencyKey() };
    setIsSending(true);
    try {
      const res = await dispatchManagerSubscriptionsBulkNotify(payload, idempKeyRef.current.key);
      if (!res.success) {
        const fallback = tManagerUi('bulk_notify_toast_error', { channel });
        const code = res.statusCode ?? 0;
        const msg = code >= StatusCodes.BAD_REQUEST && code < StatusCodes.INTERNAL_SERVER_ERROR && code !== StatusCodes.UNAUTHORIZED && res.errorCode !== 'INVALID_RESPONSE_SCHEMA'
          ? resolveSafeApiErrorMessage(res.message, code, fallback)
          : fallback;
        toast.error(msg, { id: 'subs-bulk-notify-error' });
        return;
      }
      idempKeyRef.current = null;
      onDispatched(res.data);
      onClose();
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-overlay shadow-dialog"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text flex items-center justify-center">
              {isEmail ? <Mail size={18} strokeWidth={2} /> : <Smartphone size={18} strokeWidth={2} />}
            </div>
            <div>
              <h2 id={titleId} className="text-base font-bold text-text-primary">
                Bulk {isEmail ? 'Email Statement' : 'SMS Notice'}
              </h2>
              <p className="text-xs text-text-secondary">
                {subscriptionIds.length} synced subscription{subscriptionIds.length === 1 ? '' : 's'} queued via outbox
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover cursor-pointer"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor={subjectId} className="block text-xs font-semibold text-text-secondary mb-1">
              {isEmail ? 'Email Subject' : 'SMS Title'}
            </label>
            <input
              id={subjectId}
              name="subject"
              type="text"
              maxLength={160}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          <div>
            <label htmlFor={messageId} className="block text-xs font-semibold text-text-secondary mb-1">
              Message Body
            </label>
            <textarea
              id={messageId}
              name="message"
              rows={4}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-border bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>
          <p className="text-xs text-text-secondary bg-card border border-border rounded-lg p-2.5">
            Queued notices are written to <span className="font-mono">admin_notifications</span> and <span className="font-mono">outbox_events</span> for durable {isEmail ? 'SMTP' : 'SMS gateway'} delivery.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending || subscriptionIds.length === 0}
              className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Send size={14} strokeWidth={2} />
              <span>{isSending ? 'Queueing...' : `Queue ${channel} (${subscriptionIds.length})`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
