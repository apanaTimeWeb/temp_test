'use client';
// RESPONSIBILITY: Accessible test WhatsApp dispatch modal with scroll lock, focus trap, and neutral placeholder.

import { MANAGER_WHATSAPP_TEMPLATES_LIMITS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import { useManagerWhatsappTemplatesDialogFocus } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/hooks/ManagerCommunicationWhatsappTemplatesDialogFocus';
import type { Template } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Send, Smartphone, X } from 'lucide-react';
import { useRef } from 'react';

interface ManagerCommunicationWhatsappTemplatesTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTemplate: Template;
  templateLabel: string;
  testPhone: string;
  setTestPhone: (phone: string) => void;
  onSendTest: () => void;
  isSending?: boolean;
  previewText: string;
  tManagerUi: (k: string) => string;
}

export function ManagerCommunicationWhatsappTemplatesTestModal({
  isOpen,
  onClose,
  templateLabel,
  testPhone,
  setTestPhone,
  onSendTest,
  isSending = false,
  previewText,
  tManagerUi,
}: ManagerCommunicationWhatsappTemplatesTestModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalScrollLock(isOpen);
  useManagerWhatsappTemplatesDialogFocus(dialogRef, onClose, isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSending) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="manager-wa-test-title"
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4"
      >
        <div className="flex items-center justify-between border-b border-border pb-3.5 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-success-bg text-success-text flex items-center justify-center border border-success shrink-0">
              <Smartphone size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="manager-wa-test-title" className="text-base font-bold text-text-primary truncate">
                {tManagerUi('send_test_message')}
              </h2>
              <p className="text-xs text-text-secondary truncate">{templateLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer shrink-0"
            aria-label={tManagerUi('close')}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-text-secondary leading-relaxed">
          {tManagerUi('enter_a_phone_number_to_send_a_test_version_of_this_temp_49ebdb')}
        </p>

        <div>
          <label htmlFor="test-phone-number-input" className="text-xs font-semibold text-text-primary block mb-1.5">
            {tManagerUi('phone_number')} (+91) *
          </label>
          <input
            id="test-phone-number-input"
            name="testPhone"
            data-testid="manager_whatsapp_templates-test-phone-input"
            className="w-full min-h-11 px-3 py-2 rounded-xl border border-border bg-input text-sm font-mono text-text-primary outline-none focus:border-border-focus"
            placeholder={tManagerUi('test_phone_placeholder')}
            type="tel"
            inputMode="numeric"
            maxLength={MANAGER_WHATSAPP_TEMPLATES_LIMITS.PHONE_LEN}
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value.replace(/\D/g, '').slice(0, MANAGER_WHATSAPP_TEMPLATES_LIMITS.PHONE_LEN))}
          />
        </div>

        <div className="p-3.5 rounded-xl bg-surface border border-border text-xs text-text-secondary space-y-1">
          <span className="font-semibold text-text-primary block text-xs uppercase tracking-wider">
            {tManagerUi('message_preview_label')}
          </span>
          <p className="line-clamp-3 text-xs leading-relaxed italic text-text-secondary">{previewText}</p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 sm:gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border bg-surface text-xs sm:text-sm font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer w-full sm:w-auto"
          >
            {tManagerUi('cancel')}
          </button>
          <button
            type="button"
            data-testid="manager_whatsapp_templates-test-submit-btn"
            disabled={isSending}
            onClick={onSendTest}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold px-5 rounded-xl bg-success hover:opacity-90 text-on-success cursor-pointer motion-safe:transition-opacity w-full sm:w-auto disabled:opacity-55"
          >
            <Send size={14} aria-hidden="true" />
            <span>{isSending ? tManagerUi('sending_btn') : tManagerUi('send_test')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
