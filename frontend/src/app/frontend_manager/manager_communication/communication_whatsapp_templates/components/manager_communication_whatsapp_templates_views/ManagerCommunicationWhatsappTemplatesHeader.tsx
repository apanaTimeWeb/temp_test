'use client';

import { CheckCircle2, Save, Send, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationWhatsappTemplatesHeaderProps {
  toastFeedback: string | null;
  onOpenTestModal: () => void;
  onSave: () => void;
  isSaving?: boolean;
}

export function ManagerCommunicationWhatsappTemplatesHeader({
  toastFeedback,
  onOpenTestModal,
  onSave,
  isSaving = false,
}: ManagerCommunicationWhatsappTemplatesHeaderProps) {
  const tManagerUi = useTranslations('manager.manager_whatsapp_templates.ui');

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
              {tManagerUi('whatsapp_templates')}
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success-bg text-success border border-success">
              <ShieldCheck size={13} /> Cost Protection Active
            </span>
          </div>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            System API triggers auto-dispatch 1x on critical events. Reminders &amp; follow-ups use Free WhatsApp Web.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center w-full sm:w-auto">
          <button
            type="button"
            onClick={onOpenTestModal}
            className="mgr-btn-outline inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold py-2 px-4 rounded-xl cursor-pointer hover:bg-success-bg hover:text-success hover:border-success motion-safe:transition-all flex-1 sm:flex-initial"
          >
            <Send size={14} className="text-success" />
            <span>{tManagerUi('send_test')}</span>
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="mgr-btn-primary inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold py-2 px-5 rounded-xl shadow-sm cursor-pointer motion-safe:transition-all flex-1 sm:flex-initial disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Save size={14} />
            <span>{isSaving ? 'Saving...' : 'Save Template'}</span>
          </button>
        </div>
      </div>

      {toastFeedback && (
        <div
          className="flex items-center gap-2 p-3 rounded-xl bg-success-bg border border-success text-success text-xs sm:text-sm font-semibold motion-safe:animate-fade-in"
          role="status"
        >
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{toastFeedback}</span>
        </div>
      )}
    </>
  );
}
