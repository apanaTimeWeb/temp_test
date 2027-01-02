'use client';
// RESPONSIBILITY: Accessible confirmation modal before resetting a library-wide WhatsApp template to canonical default.

import { useManagerWhatsappTemplatesDialogFocus } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/hooks/ManagerCommunicationWhatsappTemplatesDialogFocus';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

interface ManagerCommunicationWhatsappTemplatesResetModalProps {
  isOpen: boolean;
  templateLabel: string;
  isResetting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ManagerCommunicationWhatsappTemplatesResetModal({
  isOpen,
  templateLabel,
  isResetting,
  onCancel,
  onConfirm,
}: ManagerCommunicationWhatsappTemplatesResetModalProps) {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalScrollLock(isOpen);
  useManagerWhatsappTemplatesDialogFocus(dialogRef, onCancel, isOpen && !isResetting);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-tpl-reset-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isResetting) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-dialog space-y-4"
      >
        <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-warning-bg text-warning-text border border-warning flex items-center justify-center shrink-0">
              <RotateCcw size={16} aria-hidden="true" />
            </div>
            <h2 id="wa-tpl-reset-title" className="text-base font-bold text-text-primary">
              {tUi('reset_default_confirm_title')}
            </h2>
          </div>
          <button
            type="button"
            disabled={isResetting}
            onClick={onCancel}
            aria-label={tUi('close_dialog')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
          {tUi('reset_default_confirm_body', { name: templateLabel })}
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            disabled={isResetting}
            onClick={onCancel}
            className="min-h-11 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
          >
            {tUi('cancel')}
          </button>
          <button
            type="button"
            data-testid="manager_whatsapp_templates-reset-default-confirm-btn"
            disabled={isResetting}
            onClick={onConfirm}
            className="min-h-11 px-4 py-2 rounded-xl border border-warning bg-warning-bg text-xs font-semibold text-warning-text hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            {isResetting ? tUi('resetting_default_btn') : tUi('reset_default_confirm_btn')}
          </button>
        </div>
      </div>
    </div>
  );
}
