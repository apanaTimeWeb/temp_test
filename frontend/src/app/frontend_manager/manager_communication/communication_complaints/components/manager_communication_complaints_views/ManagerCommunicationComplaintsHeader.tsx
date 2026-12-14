'use client';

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
  const tManagerUi = useTranslations('manager.manager_complaints.ui');

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-primary-subtle border border-border text-text-primary flex items-center justify-center shrink-0">
              <MessageSquare size={20} />
            </span>
            <span>{tManagerUi('complaints')}</span>
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-1">
            Track, investigate, and resolve student complaints and facility maintenance requests in real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onPrint}
            className="mgr-btn-outline inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold py-2 px-3.5 rounded-xl border border-border bg-card hover:bg-surface-hover text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            title="Print complaints summary"
          >
            <Printer size={14} />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="mgr-btn-primary inline-flex items-center gap-2 text-xs sm:text-sm font-semibold py-2 px-4 rounded-xl shadow-md cursor-pointer motion-safe:transition-all bg-primary text-text-primary-foreground hover:opacity-95"
          >
            <MessageSquarePlus size={16} />
            <span>Lodge Complaint</span>
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="mb-4 flex items-center justify-between rounded-xl bg-success-bg border border-border p-3 text-xs text-success">
          <div className="flex items-center gap-2">
            <CheckCircle size={15} />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button type="button" onClick={onDismissToast} className="text-success hover:text-text-primary cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}
