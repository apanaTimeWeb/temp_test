'use client';

import type { ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { normalizeWhatsAppDigits } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/utils/ManagerFinanceAutoSuspendCsvAndWhatsapp';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { AlertCircle, Armchair, Copy, MessageCircle, Phone, Send, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerFinanceAutoSuspendWhatsAppModalProps {
  isOpen: boolean;
  student: SuspendedStudent | null;
  onClose: () => void;
  onSentSuccess: (studentKey: string) => void;
}

export default function ManagerFinanceAutoSuspendWhatsAppModal({
  isOpen,
  student,
  onClose,
  onSentSuccess,
}: ManagerFinanceAutoSuspendWhatsAppModalProps) {
  const tManagerUi = useTranslations('manager.manager_auto_suspend.ui');
  const titleId = useId();
  const phoneId = useId();
  const msgId = useId();
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !student) return;
    setPhone(student.phone || '');
    setMessage(
      tManagerUi('wa_notice_body', {
        name: student.studentName,
        smartId: student.smartId,
        seat: student.seat,
        shift: student.shift,
        days: student.daysOverdue,
      }),
    );

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, student, onClose, tManagerUi]);

  if (!isOpen || !student) return null;

  const handleCopy = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      toast.error(tManagerUi('toast_wa_copy_failed'), { id: 'autosuspend-wa-copy-error' });
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      toast.success(tManagerUi('toast_wa_copy_success'), { id: 'autosuspend-wa-copy-success' });
    } catch {
      toast.error(tManagerUi('toast_wa_copy_failed'), { id: 'autosuspend-wa-copy-error' });
    }
  };

  const handleSendWhatsApp = () => {
    const targetPhone = normalizeWhatsAppDigits(phone);
    if (!targetPhone) {
      toast.error(tManagerUi('toast_wa_invalid_phone'), { id: 'autosuspend-wa-invalid-phone' });
      return;
    }
    const url = `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: message,
      messageType: 'fee_reminder',
    });

    onSentSuccess(student.backendId ?? String(student.id));
    toast.success(tManagerUi('toast_wa_send_success', { name: student.studentName }), {
      id: 'autosuspend-wa-send-success',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm motion-safe:animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success-bg text-success-text border border-border">
              <MessageCircle size={22} aria-hidden="true" />
            </div>
            <div>
              <h3 id={titleId} className="text-lg font-bold text-text-primary tracking-tight">
                {tManagerUi('wa_modal_title')}
              </h3>
              <p className="text-xs text-text-secondary">{tManagerUi('wa_modal_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={tManagerUi('close')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-surface-highlight border border-border space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <User size={15} className="text-text-secondary" aria-hidden="true" />
              <span className="font-bold text-sm text-text-primary">{student.studentName}</span>
              <span className="text-xs font-mono text-text-secondary">({student.smartId})</span>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-danger-bg text-danger-text border border-border">
              {tManagerUi('days_overdue_count', { count: student.daysOverdue })}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-text-secondary flex-wrap pt-1">
            <span className="flex items-center gap-1">
              <Armchair size={13} className="text-text-primary" aria-hidden="true" />
              <span>
                {tManagerUi('seat')}: <strong className="text-text-primary">{student.seat}</strong> ({student.shift})
              </span>
            </span>
            <span className="flex items-center gap-1">
              <AlertCircle size={13} className="text-warning-text" aria-hidden="true" />
              <span>
                {tManagerUi('suspended_since')}: <strong className="text-text-primary">{student.suspendedSince}</strong>
              </span>
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={phoneId} className="block text-xs font-semibold text-text-secondary uppercase tracking-wider">
            {tManagerUi('wa_phone_label')}
          </label>
          <div className="relative">
            <input
              maxLength={15}
              id={phoneId}
              name="phone"
              type="tel"
              inputMode="tel"
              pattern="^[0-9+\-\s()]{7,15}$"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''))}
              placeholder={tManagerUi('wa_phone_placeholder')}
              className="mgr-input !pr-10 text-xs w-full font-mono"
            />
            <Phone size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor={msgId} className="block text-xs font-semibold text-text-secondary uppercase tracking-wider">
              {tManagerUi('wa_message_label')}
            </label>
            <span className="text-xs text-text-secondary">{tManagerUi('char_count', { count: message.length })}</span>
          </div>
          <textarea
            maxLength={1000}
            id={msgId}
            name="message"
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-border bg-input p-3 text-xs text-text-primary leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring resize-y font-sans"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {tManagerUi('cancel')}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Copy size={13} aria-hidden="true" />
            <span>{tManagerUi('btn_copy_text')}</span>
          </button>
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success cursor-pointer motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Send size={13} aria-hidden="true" />
            <span>{tManagerUi('btn_send_wa')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
