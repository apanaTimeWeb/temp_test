'use client';
// RESPONSIBILITY: Reply composer section for AdminSettingsSupportTicketDetailDialog.

import { createIdempotencyKey } from '@/lib/api';
import { toast } from '@/lib/toast';
import { replyToAdminSupportTicket } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { resolveAdminSettingsSupportErrorMessage } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

interface AdminSettingsSupportTicketReplyBoxProps {
  ticketId: string;
  onReplySent: () => void;
}

export function AdminSettingsSupportTicketReplyBox({
  ticketId,
  onReplySent,
}: AdminSettingsSupportTicketReplyBoxProps) {
  const t = useTranslations('ADMIN_SUPPORT');
  const getLabel = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]) ? t(key as Parameters<typeof t>[0]) : fallback;
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const replyKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const handleSendReply = async () => {
    const trimmed = replyText.trim();
    if (trimmed.length < 2 || isSendingReply) return;
    const sig = `${ticketId}:${trimmed}`;
    if (replyKeyRef.current?.sig !== sig) replyKeyRef.current = { sig, key: createIdempotencyKey() };
    setIsSendingReply(true);
    try {
      const res = await replyToAdminSupportTicket(ticketId, trimmed, replyKeyRef.current.key);
      if (!res.success) {
        toast.error(res.message || getLabel('REPLY_FAILED_TOAST', 'Failed to send reply.'), { id: 'admin-settings-support-reply-error' });
        return;
      }
      replyKeyRef.current = null;
      setReplyText('');
      toast.success(getLabel('REPLY_SENT_TOAST', 'Reply sent.'), { id: 'admin-settings-support-reply-ok' });
      onReplySent();
    } catch (err) {
      toast.error(
        resolveAdminSettingsSupportErrorMessage(err, {
          network: t('ERROR_NETWORK'),
          timeout: t('ERROR_TIMEOUT'),
          generic: getLabel('REPLY_FAILED_TOAST', 'Failed to send reply.'),
        }),
        { id: 'admin-settings-support-reply-error' },
      );
    } finally {
      setIsSendingReply(false);
    }
  };

  return (
    <div className="space-y-2 border-t border-border pt-3">
      <label htmlFor="admin-support-reply-input" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
        {getLabel('REPLY_LABEL', 'Add Reply')}
      </label>
      <textarea
        id="admin-support-reply-input"
        data-testid="admin_support-reply-input"
        maxLength={4000}
        rows={2}
        value={replyText}
        onChange={(e) => setReplyText(e.target.value)}
        placeholder={getLabel('REPLY_PLACEHOLDER', 'Write a follow-up message for the support team...')}
        className="w-full resize-none rounded-xl border border-border bg-input px-3 py-2 text-xs text-text-primary placeholder:text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      />
      <div className="flex justify-end">
        <button
          type="button"
          disabled={isSendingReply || replyText.trim().length < 2}
          data-testid="admin-support-send-reply-btn"
          onClick={() => void handleSendReply()}
          className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50 cursor-pointer"
        >
          {isSendingReply ? getLabel('REPLY_SENDING', 'Sending...') : getLabel('REPLY_SEND', 'Send Reply')}
        </button>
      </div>
    </div>
  );
}
