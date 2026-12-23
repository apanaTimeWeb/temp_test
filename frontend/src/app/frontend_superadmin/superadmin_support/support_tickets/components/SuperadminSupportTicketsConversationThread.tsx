'use client';

import React from 'react';
import { Headphones, Lock, MessageSquare, Paperclip, Send, ShieldCheck, Zap } from 'lucide-react';
import type { SuperadminSupportTicketMessage } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

interface SuperadminSupportTicketsConversationThreadProps {
  messages: SuperadminSupportTicketMessage[];
  messagesEndRef: React.Ref<HTMLDivElement>;
  isInternalNote: boolean;
  setIsInternalNote: (val: boolean) => void;
  replyText: string;
  setReplyText: (val: string) => void;
  operationMessage: string;
  setOperationMessage: (val: string) => void;
  handleSendReply: () => void;
  onOpenAttachments: () => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}

export default function SuperadminSupportTicketsConversationThread({
  messages,
  messagesEndRef,
  isInternalNote,
  setIsInternalNote,
  replyText,
  setReplyText,
  operationMessage,
  setOperationMessage,
  handleSendReply,
  onOpenAttachments,
  t,
}: SuperadminSupportTicketsConversationThreadProps) {
  return (
    <div className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 gap-2.5 overflow-hidden">
      <div className="flex-1 min-h-[160px] flex flex-col rounded-xl border border-border bg-surface p-3 shadow-card overflow-hidden">
        <div className="flex items-center justify-between pb-2 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <MessageSquare size={14} className="text-primary-text" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">Helpdesk Message Stream</h3>
          </div>
          <span className="text-xs text-text-secondary flex items-center gap-1.5">
            <ShieldCheck size={12} className="text-success-text" /> End-to-end Audited Support Thread
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-2 pt-2">
          {messages.map((msg) => {
            const isStaff = msg.role === 'support_agent';
            const isSystem = msg.role === 'system';
            if (isSystem) {
              return (
                <div key={msg.id} className="flex items-center justify-center my-1.5">
                  <div className="px-3 py-1 rounded-xl bg-card border border-border text-xs text-text-secondary font-medium flex items-center gap-2">
                    <Zap size={11} className="text-warning-text shrink-0" />
                    <span>{msg.text}</span>
                    <span className="text-text-secondary text-xs">• {msg.timestamp}</span>
                  </div>
                </div>
              );
            }
            return (
              <div key={msg.id} className={`flex items-start gap-3 ${isStaff ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm font-bold text-xs ${isStaff ? 'bg-success-bg border border-success-border text-success-text' : 'bg-primary-subtle border border-primary-border text-primary-text'}`}>
                  {isStaff ? <Headphones size={15} /> : msg.sender.charAt(0)}
                </div>
                <div className={`flex-1 min-w-0 flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}>
                  <div className={`flex items-center gap-2 mb-0.5 ${isStaff ? 'flex-row-reverse' : ''}`}>
                    <span className="text-xs font-bold text-text-primary">{msg.sender}</span>
                    <span className={`text-xs uppercase font-bold px-1.5 py-0.5 rounded ${isStaff ? 'bg-success-bg text-success-text border border-success-border' : 'bg-primary-subtle text-primary-text border border-primary-border'}`}>
                      {isStaff ? 'Support Staff' : 'Library Admin'}
                    </span>
                    <span className="text-xs text-text-secondary">{msg.timestamp}</span>
                  </div>
                  <div className={`p-3 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-sm max-w-2xl ${isStaff ? 'bg-card border border-success-border rounded-tr-xs text-text-primary' : 'bg-card border border-primary-border rounded-tl-xs text-text-primary'}`}>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="shrink-0 rounded-xl border border-border bg-surface p-3 shadow-card space-y-2">
        {operationMessage && (
          <div className="rounded-lg border border-warning-border bg-warning-bg p-2 text-xs text-warning-text flex items-center gap-2" role="alert">
            <span>{operationMessage}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-card p-0.5 rounded-xl border border-border">
            <button
              type="button"
              aria-pressed={!isInternalNote}
              className={`min-h-11 text-xs font-bold px-3 py-1 rounded-lg motion-safe:transition-all cursor-pointer flex items-center gap-1.5 motion-safe:active:scale-[0.97] ${!isInternalNote ? 'bg-primary text-on-primary shadow-md' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`}
              onClick={() => setIsInternalNote(false)}
              data-testid="superadmin-support-tickets-support-tickets-detail-public-reply-5"
            >
              <Send size={11} />
              <span>{t('COPY.PUBLIC_REPLY')}</span>
            </button>
            <button
              type="button"
              aria-pressed={isInternalNote}
              className={`min-h-11 text-xs font-bold px-3 py-1 rounded-lg motion-safe:transition-all cursor-pointer flex items-center gap-1.5 motion-safe:active:scale-[0.97] ${isInternalNote ? 'bg-warning-bg text-warning-text border border-warning-border shadow-md' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'}`}
              onClick={() => setIsInternalNote(true)}
              data-testid="superadmin-support-tickets-support-tickets-detail-internal-note-hidden-6"
            >
              <Lock size={11} />
              <span>{t('COPY.INTERNAL_NOTE_HIDDEN')}</span>
            </button>
          </div>
          <span className="text-xs text-text-secondary">{isInternalNote ? '🔒 Visible only to platform team' : '✉️ Visible to library admin'}</span>
        </div>
        <div className={`relative rounded-xl border motion-safe:transition-colors ${isInternalNote ? 'border-warning-border bg-warning-bg text-warning-text' : 'border-border bg-input text-text-primary'} p-2.5 shadow-inner`}>
          <label htmlFor="superadmin-support-ticket-reply-text" className="sr-only">{isInternalNote ? t('COPY.INTERNAL_NOTE_TEXT') : t('COPY.PUBLIC_REPLY_TEXT')}</label>
          <textarea
            id="superadmin-support-ticket-reply-text"
            maxLength={5000}
            rows={2}
            className="w-full bg-transparent text-xs sm:text-sm text-text-primary placeholder:text-text-secondary outline-none resize-none min-h-[50px] max-h-[75px]"
            placeholder={isInternalNote ? t('COPY.TYPE_PRIVATE_NOTE_PLACEHOLDER') : t('COPY.TYPE_REPLY_TO_TENANT_PLACEHOLDER')}
            value={replyText}
            onChange={(e) => {
              setReplyText(e.target.value);
              setOperationMessage('');
            }}
            data-testid="superadmin-support-tickets-support-tickets-detail-superadmin-support-ticket-reply-text-7"
          />
          <div className="flex items-center justify-between pt-1.5 border-t border-border mt-1">
            <button
              type="button"
              onClick={onOpenAttachments}
              aria-label={t('COPY.ATTACH_FILE_UNAVAILABLE')}
              className="text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-surface-hover cursor-pointer flex items-center gap-1.5 text-xs motion-safe:transition-colors"
              data-testid="superadmin-support-tickets-support-tickets-detail-attach-file-unavailable-8"
            >
              <Paperclip size={13} />
              <span className="text-xs hidden sm:inline">Attach diagnostics</span>
            </button>
            <button
              type="button"
              className={`min-h-11 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold motion-safe:transition-all shadow-md motion-safe:active:scale-[0.97] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${isInternalNote ? 'bg-warning-bg border border-warning-border text-warning-text hover:bg-surface-hover' : 'bg-primary hover:bg-primary-hover text-on-primary'}`}
              onClick={handleSendReply}
              disabled={!replyText.trim()}
              data-testid="superadmin-support-tickets-support-tickets-detail-add-note-9"
            >
              <Send size={12} />
              <span>{isInternalNote ? t('COPY.ADD_NOTE') : t('COPY.SEND_REPLY')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
