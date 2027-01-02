'use client';

// RESPONSIBILITY: Ticket detail modal with two-way reply thread, close/reopen lifecycle, and attachment download.

import {
  downloadManagerHelpSupportAttachment,
  replyManagerHelpSupportTicket,
  updateManagerHelpSupportTicketStatus,
} from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api';
import { MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.query_keys';
import type { ManagerSettingsHelpSupportTicket } from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';
import {
  formatHelpSupportIstTimestamp,
  nextHelpSupportIdempotencyKey,
  resolveSafeHelpSupportErrorMessage,
} from '@/app/frontend_manager/manager_settings/settings_help_support/utils/ManagerSettingsHelpSupportFormatting';
import { createIdempotencyKey } from '@/lib/api';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Paperclip, RotateCcw, Send, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

interface ManagerSettingsHelpSupportTicketDetailModalProps {
  ticket: ManagerSettingsHelpSupportTicket | null;
  onClose: () => void;
  onTicketUpdated?: () => void;
}

export function ManagerSettingsHelpSupportTicketDetailModal({
  ticket,
  onClose,
  onTicketUpdated,
}: ManagerSettingsHelpSupportTicketDetailModalProps) {
  const t = useTranslations('manager.manager_help_support.ui');
  const queryClient = useQueryClient();
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [localTicket, setLocalTicket] = useState<ManagerSettingsHelpSupportTicket | null>(ticket);
  const replyKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const statusKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const isBusy = isSending || isUpdatingStatus || isDownloading;

  useModalScrollLock(Boolean(ticket));

  useEffect(() => {
    setLocalTicket(ticket);
    setReplyText('');
  }, [ticket]);

  useEffect(() => {
    if (!ticket) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isBusy) onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ticket, isBusy, onClose]);

  if (!localTicket) return null;
  const messages = localTicket.messages ?? [];
  const targetId = localTicket.backendId ?? localTicket.id;
  const isClosed = localTicket.status === 'Closed';

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = replyText.trim();
    if (clean.length < 2 || isSending) return;
    setIsSending(true);
    try {
      const idemKey = nextHelpSupportIdempotencyKey(replyKeyRef, `${targetId}:${clean}`, createIdempotencyKey);
      const res = await replyManagerHelpSupportTicket(targetId, clean, idemKey);
      if (!res.success) {
        toast.error(resolveSafeHelpSupportErrorMessage(res.message, res.statusCode, res.errorCode, t('reply_failed')), { id: 'mgr-support-reply-err' });
        return;
      }
      replyKeyRef.current = null;
      setLocalTicket(res.data);
      setReplyText('');
      toast.success(t('reply_sent'), { id: 'mgr-support-reply-ok' });
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.all });
      onTicketUpdated?.();
    } finally {
      setIsSending(false);
    }
  };

  const handleToggleStatus = async () => {
    if (isUpdatingStatus) return;
    const nextStatus = isClosed ? 'OPEN' : 'CLOSED';
    setIsUpdatingStatus(true);
    try {
      const idemKey = nextHelpSupportIdempotencyKey(statusKeyRef, `${targetId}:${nextStatus}`, createIdempotencyKey);
      const res = await updateManagerHelpSupportTicketStatus(targetId, nextStatus, idemKey);
      if (!res.success) {
        toast.error(resolveSafeHelpSupportErrorMessage(res.message, res.statusCode, res.errorCode, t('status_update_failed')), { id: 'mgr-support-status-err' });
        return;
      }
      statusKeyRef.current = null;
      setLocalTicket(res.data);
      toast.success(nextStatus === 'CLOSED' ? t('ticket_closed_success') : t('ticket_reopened_success'), { id: 'mgr-support-status-ok' });
      void queryClient.invalidateQueries({ queryKey: MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS.all });
      onTicketUpdated?.();
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDownloadAttachment = async () => {
    if (!localTicket.attachmentName || isDownloading) return;
    setIsDownloading(true);
    try {
      const res = await downloadManagerHelpSupportAttachment(targetId);
      if (!res.ok) {
        toast.error(t('attachment_download_failed'), { id: 'mgr-support-dl-err' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = localTicket.attachmentName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error(t('attachment_download_failed'), { id: 'mgr-support-dl-err' });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !isBusy) onClose(); }}>
      <div
        role="dialog" aria-modal="true" aria-labelledby="mgr-support-ticket-detail-title"
        data-testid="manager_settings_help_support-detail-modal"
        className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border bg-surface p-4">
          <div className="min-w-0">
            <p className="text-xs font-mono font-bold text-primary-text">{localTicket.id}</p>
            <h2 id="mgr-support-ticket-detail-title" className="text-sm font-bold text-text-primary truncate">{localTicket.subject}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t('close_ticket_details')} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-3">
            <div><span className="text-text-secondary block">{t('category')}</span><span className="font-semibold text-text-primary">{localTicket.category}</span></div>
            <div><span className="text-text-secondary block">{t('status')}</span><span className="font-semibold text-text-primary">{localTicket.status}</span></div>
          </div>

          {localTicket.description && (
            <div className="rounded-xl border border-border bg-card p-3 space-y-1">
              <p className="font-semibold uppercase tracking-wider text-text-secondary">{t('description')}</p>
              <p className="whitespace-pre-wrap text-text-primary leading-relaxed">{localTicket.description}</p>
            </div>
          )}

          {localTicket.attachmentName && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-2 min-w-0">
                <Paperclip size={14} className="text-primary-text shrink-0" />
                <span className="truncate font-medium text-text-primary">{localTicket.attachmentName}</span>
              </div>
              <button
                type="button" data-testid="manager_settings_help_support-btn-download-attachment"
                disabled={isDownloading} onClick={() => void handleDownloadAttachment()}
                className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 font-semibold text-text-primary hover:bg-surface-hover cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Download size={14} /><span>{t('download_attachment')}</span>
              </button>
            </div>
          )}

          {localTicket.resolutionNotes && (
            <div className="rounded-xl border border-border bg-success-bg p-3 space-y-1">
              <p className="font-semibold uppercase tracking-wider text-success-text">{t('resolution_notes')}</p>
              <p className="whitespace-pre-wrap text-text-primary leading-relaxed">{localTicket.resolutionNotes}</p>
            </div>
          )}

          <div className="space-y-2">
            <p className="font-semibold uppercase tracking-wider text-text-secondary">{t('replies_thread_title')} ({messages.length})</p>
            {messages.length === 0 ? (
              <p className="rounded-xl border border-border bg-card p-3 text-text-secondary">{t('no_replies_yet')}</p>
            ) : (
              messages.map((msg) => (
                <div key={msg.id || `${msg.role}-${msg.timestamp}`} className={`rounded-xl border p-3 space-y-1 ${msg.role === 'support_agent' || msg.role === 'superadmin' ? 'border-border bg-info-bg' : 'border-border bg-card'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-text-primary">{msg.sender}</span>
                    <span className="font-mono text-text-secondary">{formatHelpSupportIstTimestamp(msg.timestamp)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-text-primary leading-relaxed">{msg.text}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={(e) => void handleSendReply(e)} className="space-y-2 pt-2 border-t border-border">
            <label htmlFor="mgr-support-reply-input" className="block font-semibold text-text-primary">{t('add_reply_label')}</label>
            <textarea
              id="mgr-support-reply-input" name="replyMessage"
              data-testid="manager_settings_help_support-reply-input"
              rows={3} maxLength={4000} value={replyText} onChange={(e) => setReplyText(e.target.value)}
              placeholder={t('reply_placeholder')}
              className="mgr-input w-full rounded-xl border border-border bg-surface p-3 text-xs resize-none"
            />
            <div className="flex items-center justify-end">
              <button
                type="submit" data-testid="manager_settings_help_support-btn-send-reply"
                disabled={isSending || replyText.trim().length < 2}
                className="mgr-btn-primary min-h-11 inline-flex items-center gap-1.5 px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Send size={14} /><span>{t('send_reply')}</span>
              </button>
            </div>
          </form>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface p-3">
          <button
            type="button" data-testid="manager_settings_help_support-btn-toggle-status"
            disabled={isUpdatingStatus} onClick={() => void handleToggleStatus()}
            className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          >
            {isClosed ? <RotateCcw size={14} /> : null}
            <span>{isClosed ? t('reopen_ticket') : t('close_ticket')}</span>
          </button>
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer">
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
