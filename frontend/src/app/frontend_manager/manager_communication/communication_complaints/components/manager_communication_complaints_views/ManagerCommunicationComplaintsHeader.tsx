'use client';
// RESPONSIBILITY: Render localized complaints page header, print/lodge actions, and dismissible status banner.

import { CheckCircle, MessageSquare, MessageSquarePlus, Printer, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerCommunicationComplaintsHeaderProps {
  toastMessage: string | null;
  onDismissToast: () => void;
  onPrint: () => void;
  onOpenAddModal: () => void;
}

export function ManagerCommunicationComplaintsHeader({
  toastMessage,
  onDismissToast,
  onPrint,
  onOpenAddModal,
}: ManagerCommunicationComplaintsHeaderProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-primary-subtle border border-border text-text-primary flex items-center justify-center shrink-0">
              <MessageSquare size={20} aria-hidden="true" />
            </span>
            <span>{tUi('complaints')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            {tUi('header_subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs sm:text-sm font-semibold py-2 px-3.5 rounded-xl border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            title={tUi('print_summary_title')}
          >
            <Printer size={14} aria-hidden="true" />
            <span>{tUi('print_report')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex min-h-11 items-center gap-2 text-xs sm:text-sm font-semibold py-2 px-4 rounded-xl shadow-sm cursor-pointer motion-safe:transition-colors bg-primary text-on-primary"
          >
            <MessageSquarePlus size={16} aria-hidden="true" />
            <span>{tUi('lodge_complaint')}</span>
          </button>
        </div>
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-2 rounded-xl bg-success-bg border border-success p-3 text-xs text-success-text"
        >
          <div className="flex items-center gap-2">
            <CheckCircle size={15} aria-hidden="true" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label={tUi('dismiss_banner')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-success-text hover:text-text-primary cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
