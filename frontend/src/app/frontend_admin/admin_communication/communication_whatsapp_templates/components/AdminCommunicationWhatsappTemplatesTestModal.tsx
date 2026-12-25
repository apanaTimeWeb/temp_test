'use client';

import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Send, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export interface AdminCommunicationWhatsappTemplatesTestModalProps {
  showTest: boolean;
  setShowTest: (open: boolean) => void;
  testPhone: string;
  setTestPhone: (phone: string) => void;
  onSendTest: () => void;
}

const INDIAN_MOBILE_10_REGEX = /^[6-9]\d{9}$/;

export function AdminCommunicationWhatsappTemplatesTestModal({
  showTest,
  setShowTest,
  testPhone,
  setTestPhone,
  onSendTest,
}: AdminCommunicationWhatsappTemplatesTestModalProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');
  const [phoneError, setPhoneError] = useState('');

  if (!showTest) return null;

  const invalidMsg = typeof t.has === 'function' && t.has('WHATSAPP_TEST_PHONE_10_DIGIT_INVALID')
    ? t('WHATSAPP_TEST_PHONE_10_DIGIT_INVALID')
    : 'Enter a valid 10-digit Indian mobile number starting with 6-9.';

  const closeModal = () => {
    setPhoneError('');
    setTestPhone('');
    setShowTest(false);
  };

  const handleSubmit = () => {
    const digits = testPhone.replace(/\D/g, '');
    if (!INDIAN_MOBILE_10_REGEX.test(digits)) {
      setPhoneError(invalidMsg);
      return;
    }
    setPhoneError('');
    onSendTest();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) closeModal(); }}>
      <DialogContent className="relative w-full max-w-sm rounded-2xl border border-border bg-overlay p-6 text-text-primary shadow-dialog space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <DialogTitle className="text-base font-bold text-text-primary flex items-center gap-2">
            <Send size={16} className="text-success-text" aria-hidden="true" />
            {t('WHATSAPP_TEST_DIALOG_TITLE')}
          </DialogTitle>
          <button
            type="button"
            data-testid="admin_communication-page-control-001"
            onClick={closeModal}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl p-1.5 text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            aria-label={t('WHATSAPP_TEMPLATE_CLOSE_DIALOG')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <DialogDescription className="text-xs text-text-secondary">
          {t('WHATSAPP_TEST_LIVE_DESCRIPTION')}
        </DialogDescription>
        <div>
          <label
            className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1"
            htmlFor="admin-communication-test-phone"
          >
            {t('WHATSAPP_PHONE_LABEL')}
          </label>
          <input
            id="admin-communication-test-phone"
            data-testid="admin_communication-test-phone-input"
            className="min-h-11 w-full rounded-xl border border-border bg-input px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focus font-mono"
            type="tel"
            autoComplete="tel"
            maxLength={10}
            placeholder="10-digit mobile number"
            aria-invalid={Boolean(phoneError)}
            aria-describedby={phoneError ? 'admin-communication-test-phone-error' : undefined}
            value={testPhone}
            onChange={(e) => {
              setTestPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
              if (phoneError) setPhoneError('');
            }}
          />
          {phoneError && (
            <p id="admin-communication-test-phone-error" role="alert" className="mt-1.5 text-xs text-danger-text">
              {phoneError}
            </p>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
          <button
            data-testid="admin_communication-page-control-002"
            type="button"
            onClick={closeModal}
            className="min-h-11 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {t('WHATSAPP_BUTTON_CANCEL')}
          </button>
          <button
            data-testid="admin_communication-page-control-003"
            type="button"
            onClick={handleSubmit}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-4 py-2 text-xs font-semibold text-on-success shadow-lg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-40"
            disabled={!testPhone.trim()}
          >
            <Send size={13} aria-hidden="true" />
            {t('WHATSAPP_TEST_SEND_WA')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
export default AdminCommunicationWhatsappTemplatesTestModal;
