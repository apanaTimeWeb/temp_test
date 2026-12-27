'use client';

import { useManagerRenewalsDialogFocus } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/ManagerFinanceRenewalsDialogFocus';
import {
  formatRenewalMinorInr,
  getRenewalTemplates,
  openRenewalWhatsAppReminder,
  personalizeRenewalTemplate,
  type RenewalMessageItem,
} from '@/app/frontend_manager/manager_finance/finance_renewals/utils/ManagerFinanceRenewalsActionHelpers';
import { CheckCircle2, MessageSquare, Send, ShieldCheck, X } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export type RenewalRecord = RenewalMessageItem;

interface ManagerFinanceRenewalsBulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  renewals: RenewalRecord[];
  onComplete: () => void;
}

/** Accessible bulk WhatsApp reminder queue dialog for renewal follow-ups. */
export function ManagerFinanceRenewalsBulkWhatsAppModal({
  isOpen,
  onClose,
  renewals,
  onComplete,
}: ManagerFinanceRenewalsBulkWhatsAppModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const templateId = useId();
  const templates = useMemo(() => getRenewalTemplates(), []);
  const [openedKeys, setOpenedKeys] = useState<Set<string>>(new Set());
  const [selectedTemplate, setSelectedTemplate] = useState(() => templates[0].text);

  useManagerRenewalsDialogFocus(dialogRef, onClose, isOpen && renewals.length > 0);

  if (!isOpen || renewals.length === 0) return null;

  const handleSendSingle = (item: RenewalRecord) => {
    const result = openRenewalWhatsAppReminder(item.phone, personalizeRenewalTemplate(selectedTemplate, item));
    if (!result.ok) {
      const msg = result.reason === 'popup_blocked'
        ? 'Browser blocked the WhatsApp popup. Allow popups and try again.'
        : `No valid phone number recorded for ${item.studentName}.`;
      toast.error(msg, { id: 'renewals-wa-single-error' });
      return;
    }
    setOpenedKeys((prev) => new Set(prev).add(String(item.id)));
    toast.success(`Renewal reminder opened for ${item.studentName} (${result.maskedPhone ?? '••••'})`, {
      id: 'renewals-wa-single-open',
    });
  };

  const openedCount = openedKeys.size;
  const totalCount = renewals.length;
  const progressPct = Math.round((openedCount / totalCount) * 100);
  const isComplete = openedCount === totalCount;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80 backdrop-blur-sm motion-safe:animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-overlay border border-border rounded-2xl shadow-dialog flex flex-col max-h-[90vh] overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success text-on-success flex items-center justify-center shadow-sm">
              <MessageSquare size={20} aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id={titleId} className="text-base font-bold text-text-primary">
                  Bulk Renewal WhatsApp Reminders
                </h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success text-on-success">
                  {renewals.length} Students in Queue
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Send personalized WhatsApp renewal alerts and payment reminders directly to members.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label="Close"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          <div className="p-3.5 rounded-xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">Dispatch Progress</span>
              <span className="text-sm font-bold text-text-primary">
                {openedCount} of {totalCount} Reminders Dispatched ({progressPct}%)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <progress
                className="fin-renewals-progress w-28 sm:w-36 h-2.5"
                max={100}
                value={Math.min(100, Math.max(0, progressPct))}
                aria-label="Reminder dispatch progress"
              />
              {!isComplete && (
                <button
                  type="button"
                  onClick={() => {
                    const nextUnsent = renewals.find((r) => !openedKeys.has(String(r.id)));
                    if (nextUnsent) handleSendSingle(nextUnsent);
                  }}
                  className="fin-renewals-wa-btn min-h-11 inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold shadow-sm cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  title="Dispatch next reminder in queue"
                >
                  <Send size={12} aria-hidden="true" /> Next
                </button>
              )}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-text-secondary block mb-1.5">Choose Template:</span>
            <div className="flex flex-wrap gap-2">
              {templates.map((tmpl) => (
                <button
                  type="button"
                  key={tmpl.label}
                  onClick={() => setSelectedTemplate(tmpl.text)}
                  className={`min-h-11 px-3 py-1.5 text-xs rounded-xl border motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    selectedTemplate === tmpl.text
                      ? 'bg-primary text-on-primary border-primary font-bold shadow-sm'
                      : 'bg-card border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {tmpl.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={templateId} className="text-xs font-semibold text-text-secondary block mb-1">
              Message Template Preview:
            </label>
            <textarea
              maxLength={255}
              id={templateId}
              name="messageTemplate"
              rows={3}
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-border bg-input text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm"
            />
          </div>

          <div className="border border-border rounded-xl divide-y divide-border overflow-hidden bg-card max-h-60 overflow-y-auto">
            {renewals.map((r) => {
              const isOpened = openedKeys.has(String(r.id));
              const isExpired = r.daysLeft < 0;
              return (
                <div key={r.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-hover motion-safe:transition-colors">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-text-primary">{r.studentName}</p>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-highlight text-text-secondary">{r.smartId}</span>
                      <span className="text-xs text-text-secondary">{r.plan} • {r.shift}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap text-xs">
                      <span className={`px-2 py-0.5 rounded-md font-semibold text-xs border ${
                        isExpired ? 'bg-danger-bg text-danger-text border-danger' : 'bg-warning-bg text-warning-text border-warning'
                      }`}>
                        {isExpired ? `Expired ${Math.abs(r.daysLeft)} days ago` : `Expires in ${r.daysLeft} days`}
                      </span>
                      <span className="font-semibold text-text-primary">
                        Due: {formatRenewalMinorInr(r.due)}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 self-end sm:self-auto">
                    {isOpened ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-success-bg text-success-text border border-success">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Sent</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendSingle(r)}
                        className="fin-renewals-wa-btn min-h-11 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        title={`Send reminder to ${r.studentName}`}
                      >
                        <Send size={12} aria-hidden="true" />
                        <span>Send WhatsApp</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-border bg-card flex-wrap gap-2">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ShieldCheck size={14} className="text-success-text" aria-hidden="true" />
            <span>Anti-spam click-to-chat protected</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              Close
            </button>
            {isComplete && (
              <button
                type="button"
                onClick={onComplete}
                className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-sm motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                All Done &amp; Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
