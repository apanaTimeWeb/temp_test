'use client';
// RESPONSIBILITY: Localized header with cost protection badge, send test action, save button, and status banner.

import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationWhatsappTemplatesHeaderProps {
  toastFeedback: string | null;
}

export function ManagerCommunicationWhatsappTemplatesHeader({
  toastFeedback,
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
