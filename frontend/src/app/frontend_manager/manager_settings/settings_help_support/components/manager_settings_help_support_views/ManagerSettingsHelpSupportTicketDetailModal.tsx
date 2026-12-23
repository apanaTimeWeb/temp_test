'use client';

// RESPONSIBILITY: Read-only ticket detail modal displaying synced Superadmin replies and resolution notes for Manager Help & Support.

import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import type { ManagerSettingsHelpSupportTicket } from '@/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes';

interface ManagerSettingsHelpSupportTicketDetailModalProps {
  ticket: ManagerSettingsHelpSupportTicket | null;
  onClose: () => void;
}

export function ManagerSettingsHelpSupportTicketDetailModal({
  ticket,
  onClose,
}: ManagerSettingsHelpSupportTicketDetailModalProps) {
  const t = useTranslations('manager.manager_help_support.ui');
  useModalScrollLock(Boolean(ticket));

  useEffect(() => {
    if (!ticket) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ticket, onClose]);

  if (!ticket) return null;
  const messages = ticket.messages ?? [];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mgr-support-ticket-detail-title"
        className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-border bg-overlay text-text-primary shadow-dialog overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border bg-surface p-4">
          <div className="min-w-0">
            <p className="text-xs font-mono font-bold text-primary-text">{ticket.id}</p>
            <h2 id="mgr-support-ticket-detail-title" className="text-sm font-bold text-text-primary truncate">
              {ticket.subject}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close_ticket_details')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-3">
            <div><span className="text-text-secondary block">{t('category')}</span><span className="font-semibold text-text-primary">{ticket.category}</span></div>
            <div><span className="text-text-secondary block">{t('status')}</span><span className="font-semibold text-text-primary">{ticket.status}</span></div>
          </div>

          {ticket.description && (
            <div className="rounded-xl border border-border bg-card p-3 space-y-1">
              <p className="font-semibold uppercase tracking-wider text-text-secondary">{t('description')}</p>
              <p className="whitespace-pre-wrap text-text-primary leading-relaxed">{ticket.description}</p>
            </div>
          )}

          {ticket.resolutionNotes && (
            <div className="rounded-xl border border-border bg-success-bg p-3 space-y-1">
              <p className="font-semibold uppercase tracking-wider text-success">{t('resolution_notes')}</p>
              <p className="whitespace-pre-wrap text-text-primary leading-relaxed">{ticket.resolutionNotes}</p>
            </div>
          )}

          <div className="space-y-2">
            <p className="font-semibold uppercase tracking-wider text-text-secondary">
              {t('replies_thread_title')} ({messages.length})
            </p>
            {messages.length === 0 ? (
              <p className="rounded-xl border border-border bg-card p-3 text-text-secondary">{t('no_replies_yet')}</p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id || `${msg.role}-${msg.timestamp}`}
                  className={`rounded-xl border p-3 space-y-1 ${msg.role === 'support_agent' ? 'border-border bg-info-bg' : 'border-border bg-card'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-text-primary">{msg.sender}</span>
                    <span className="font-mono text-text-secondary">{msg.timestamp.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-text-primary leading-relaxed">{msg.text}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-border bg-surface p-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
