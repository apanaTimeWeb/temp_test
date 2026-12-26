'use client';
// RESPONSIBILITY: Localized header with cost protection badge, send test action, save button, and status banner.

import { CheckCircle2, Save, Send, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationWhatsappTemplatesHeaderProps {
  toastFeedback: string | null;
  onOpenTestModal: () => void;
  onSave: () => void;
  isSaving?: boolean;
  canEdit?: boolean;
}

export function ManagerCommunicationWhatsappTemplatesHeader({
  toastFeedback,
  onOpenTestModal,
  onSave,
  isSaving = false,
  canEdit = true,
}: ManagerCommunicationWhatsappTemplatesHeaderProps) {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
              {tUi('whatsapp_templates')}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface text-text-secondary border border-border">
              <ShieldCheck size={13} aria-hidden="true" />
              <span>{tUi('cost_protection_badge')}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">{tUi('header_subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center w-full sm:w-auto">
          <button
            type="button"
            data-testid="manager_whatsapp_templates-header-test-btn"
            onClick={onOpenTestModal}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs sm:text-sm font-semibold text-text-primary hover:bg-success-bg hover:text-success-text hover:border-success motion-safe:transition-colors cursor-pointer flex-1 sm:flex-initial"
          >
            <Send size={14} className="text-success-text" aria-hidden="true" />
            <span>{tUi('send_test')}</span>
          </button>
          <button
            type="button"
            data-testid="manager_whatsapp_templates-header-save-btn"
            disabled={isSaving || !canEdit}
            onClick={onSave}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2 rounded-xl border border-primary bg-primary text-xs sm:text-sm font-semibold text-on-primary hover:opacity-95 disabled:opacity-55 disabled:cursor-not-allowed motion-safe:transition-opacity cursor-pointer flex-1 sm:flex-initial"
          >
            <Save size={14} aria-hidden="true" />
            <span>{isSaving ? tUi('saving_btn') : tUi('save_template_btn')}</span>
          </button>
        </div>
      </div>

      {toastFeedback && (
        <div
          className="flex items-center gap-2 p-3 rounded-xl bg-success-bg border border-success text-success-text text-xs sm:text-sm font-semibold"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{toastFeedback}</span>
        </div>
      )}
    </>
  );
}
