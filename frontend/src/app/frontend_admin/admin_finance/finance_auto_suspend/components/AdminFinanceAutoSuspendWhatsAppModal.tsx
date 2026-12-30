'use client';

import type { AdminFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { formatAdminFinanceAutoSuspendCurrency } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/formatAdminFinanceAutoSuspendCurrency';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { AlertCircle, Armchair, Copy, MessageCircle, Phone, Send, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';
import { getCurrentUser } from '@/lib/auth';
import { scrollAndFocusElement } from '@/lib/formValidationFocus';
import { recordAdminManualWhatsappDispatch } from '@/lib/whatsapp-log';

export interface AdminFinanceAutoSuspendWhatsAppModalProps {
  isOpen: boolean;
  student: AdminFinanceAutoSuspendSuspendedStudent | null;
  onClose: () => void;
  onSentSuccess: (studentId: number) => void;
}

export function AdminFinanceAutoSuspendWhatsAppModal({
  isOpen,
  student,
  onClose,
  onSentSuccess,
}: AdminFinanceAutoSuspendWhatsAppModalProps) {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const tl = (k: string, f: string, v?: Record<string, string | number>) => (typeof t.has === 'function' && t.has(k) ? t(k, v) : f);
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !student) return;
    setPhone(student.phone || '');
    const sessionUser = getCurrentUser('admin');
    const libName = sessionUser?.libraryName?.trim();
    const branchLabel = student.branch && student.branch !== '—'
      ? student.branch
      : sessionUser?.branchName?.trim() || libName || tl('WA_DEFAULT_BRANCH', 'the library');
    const orgLabel = libName || (student.branch && student.branch !== '—' ? student.branch : 'Library Administration');
    const duesStr = formatAdminFinanceAutoSuspendCurrency(student.duesAmount, 0, student.currency);
    setMessage(
      tl('WA_MESSAGE_TEMPLATE', `Dear ${student.studentName} (Smart ID: ${student.smartId}),\n\nThis is an official notice regarding your library membership at ${branchLabel}.\n\nYour allotted seat ${student.seat} (${student.shift} Shift) is currently suspended due to pending subscription fee of ${duesStr} (${student.daysOverdue} days overdue).\n\nKindly clear your pending balance online or at the reception desk to restore your turnstile gate access immediately.\n\nWarm regards,\n${orgLabel}`, {
        name: student.studentName, smartId: student.smartId, branch: branchLabel, seat: student.seat, shift: student.shift, dues: duesStr, days: student.daysOverdue, org: orgLabel,
      }),
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, student]);

  const [phoneError, setPhoneError] = useState(false);

  if (!isOpen || !student) return null;

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(message)
        .then(() => toast.success(tl('WA_COPIED_TOAST', 'WhatsApp reminder message copied to clipboard!'), { id: 'admin-auto-suspend-wa-copy' }))
        .catch(() => undefined);
    }
  };

  const handleSendWhatsApp = () => {
    let clean = phone.replace(/\D/g, '');
    if (clean.length < 7) {
      setPhoneError(true);
      toast.error(tl('WA_PHONE_ERROR_TOAST', 'Please enter a valid mobile number before opening WhatsApp.'), { id: 'admin-auto-suspend-wa-phone-error' });
      const phoneInput = document.getElementById('admin-wa-phone-input');
      if (phoneInput) scrollAndFocusElement(phoneInput);
      return;
    }
    setPhoneError(false);
    if (clean.length === 11 && clean.startsWith('0')) clean = clean.slice(1);
    const targetPhone = clean.replace(/^00/, '');
    const url = `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (!popup) {
      toast.error(tl('WA_BLOCKED_TOAST', 'Popup was blocked by the browser. Please allow popups to open WhatsApp.'), { id: 'admin-auto-suspend-wa-blocked' });
      return;
    }
    popup.opener = null;
    recordAdminManualWhatsappDispatch({
      recipientPhone: targetPhone,
      messageContent: message,
      messageType: 'auto_suspend',
      memberId: student.memberUuid,
      branchId: student.branchId,
    });
    onSentSuccess(student.id);
    toast.success(tl('WA_OPENED_TOAST', `WhatsApp reminder opened for ${student.studentName} (${targetPhone})`, { name: student.studentName, phone: targetPhone }), { id: 'admin-auto-suspend-wa-send' });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="bg-overlay border border-border rounded-2xl shadow-dialog max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success-bg text-success-text border border-success">
              <MessageCircle size={22} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-text-primary tracking-tight">{tl('WA_MODAL_TITLE', 'Send WhatsApp Defaulter Reminder')}</DialogTitle>
              <p className="text-xs text-text-secondary">{tl('WA_MODAL_SUBTITLE', "Direct fee clearance notice sent to student's mobile number")}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tl('CLOSE_DIALOG', 'Close dialog')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
            title={tl('CLOSE_DIALOG', 'Close dialog')}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-surface-highlight border border-border flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <User size={15} className="text-text-secondary shrink-0" aria-hidden="true" />
            <span className="font-bold text-text-primary">{student.studentName}</span>
            <span className="text-text-secondary font-mono">({student.smartId})</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 font-medium text-text-secondary">
              <Armchair size={13} aria-hidden="true" />
              {tl('SEAT_LABEL', 'Seat')} {student.seat} · {student.shift}
            </span>
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded font-bold bg-danger-bg text-danger-text border border-danger tabular-nums">
              {formatAdminFinanceAutoSuspendCurrency(student.duesAmount, 0, student.currency)} {tl('DUE_SHORT', 'Due')} ({student.daysOverdue}d)
            </span>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="admin-wa-phone-input" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
            <Phone size={13} aria-hidden="true" />
            <span>{tl('WA_PHONE_LABEL', 'Target WhatsApp Number')}</span>
          </label>
          <input
            maxLength={20}
            id="admin-wa-phone-input"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            pattern="^[0-9+\s\(\)\-]{7,20}$"
            value={phone}
            aria-invalid={phoneError}
            aria-describedby={phoneError ? 'admin-wa-phone-input-error admin-wa-phone-input-hint' : 'admin-wa-phone-input-hint'}
            onChange={(e) => {
              setPhone(e.target.value.replace(/[^0-9+\-\s()]/g, ''));
              if (phoneError) setPhoneError(false);
            }}
            placeholder={tl('WA_PHONE_PLACEHOLDER', 'Enter phone with country code (e.g. +919876543210)')}
            className={`min-h-11 w-full px-4 py-2 text-sm rounded-xl border bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 ${phoneError ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'}`}
          />
          <p id="admin-wa-phone-input-hint" className="text-xs text-text-secondary">
            {tl('WA_PHONE_HINT', 'Include country code (e.g. +1, +44, +91) for international numbers.')}
          </p>
          {phoneError && (
            <p id="admin-wa-phone-input-error" role="alert" className="text-danger-text text-xs">
              {tl('WA_PHONE_VALIDATION', 'Please enter a valid mobile number (at least 7 digits).')}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="admin-wa-message-textarea" className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <MessageCircle size={13} aria-hidden="true" />
              <span>{tl('WA_TEMPLATE_LABEL', 'Message Template')}</span>
            </label>
            <span className="text-xs text-text-secondary">{tl('WA_EDITABLE_PREVIEW', 'Editable preview')}</span>
          </div>
          <textarea
            maxLength={1000}
            id="admin-wa-message-textarea"
            rows={7}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3 text-xs font-sans leading-relaxed rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring resize-none"
          />
        </div>

        <div className="p-3 rounded-xl bg-warning-bg border border-warning flex items-start gap-2.5 text-xs text-warning-text">
          <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-snug">{tl('WA_NOTICE_HINT', 'Sending will open official WhatsApp Web / Mobile app with this verified message text.')}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2 rounded-xl text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
          >
            {t('CANCEL')}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface-highlight hover:bg-surface-hover border border-border text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
          >
            <Copy size={13} aria-hidden="true" />
            <span>{tl('WA_COPY_BTN', 'Copy Text')}</span>
          </button>
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="inline-flex min-h-11 items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors"
          >
            <Send size={13} aria-hidden="true" />
            <span>{tl('WA_OPEN_BTN', 'Open WhatsApp')}</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
