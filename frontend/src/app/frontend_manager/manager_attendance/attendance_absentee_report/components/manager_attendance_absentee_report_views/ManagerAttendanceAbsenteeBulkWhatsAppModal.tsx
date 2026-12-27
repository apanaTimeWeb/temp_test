'use client';
// RESPONSIBILITY: Bulk WhatsApp click-to-chat queue dialog with localized templates, masked PII, and Tab trap.

import { MANAGER_ATTENDANCE_ABSENTEE_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import { useManagerAttendanceAbsenteeDialogA11y } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeDialogA11y';
import type { ManagerAttendanceAbsenteeReportSampleAbsentee } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import {
  buildSafeWhatsAppUrl,
  isValidWhatsAppPhone,
  maskAbsenteePhone,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportPhone';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { CheckCircle2, MessageSquare, Send, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';

function progressWidthClass(pct: number): string {
  if (pct <= 0) return 'w-0';
  if (pct <= 16) return 'w-1/6';
  if (pct <= 25) return 'w-1/4';
  if (pct <= 33) return 'w-1/3';
  if (pct <= 50) return 'w-1/2';
  if (pct <= 66) return 'w-2/3';
  if (pct <= 75) return 'w-3/4';
  if (pct < 100) return 'w-11/12';
  return 'w-full';
}

interface ManagerAttendanceAbsenteeBulkWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  absentees: ManagerAttendanceAbsenteeReportSampleAbsentee[];
  isSubmitting?: boolean;
  onComplete: () => Promise<void> | void;
}

export function ManagerAttendanceAbsenteeBulkWhatsAppModal({
  isOpen,
  onClose,
  absentees,
  isSubmitting = false,
  onComplete,
}: ManagerAttendanceAbsenteeBulkWhatsAppModalProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const templates = useMemo(() => {
    const vars = {
      name: '{name}',
      smartId: '{smartId}',
      shift: '{shift}',
      daysAbsent: '{daysAbsent}',
      lastSeen: '{lastSeen}',
    };
    return [
      { id: 'standard', label: tUi('wa_tmpl_standard_label'), text: tUi('wa_tmpl_standard_body', vars) },
      { id: 'critical', label: tUi('wa_tmpl_critical_label'), text: tUi('wa_tmpl_critical_body', vars) },
      { id: 'checkin', label: tUi('wa_tmpl_checkin_label'), text: tUi('wa_tmpl_checkin_body', vars) },
    ];
  }, [tUi]);

  const [openedKeys, setOpenedKeys] = useState<Set<string>>(new Set());
  const [skippedKeys, setSkippedKeys] = useState<Set<string>>(new Set());
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const activeTemplate = selectedTemplate || templates[0].text;

  useEffect(() => {
    if (!isOpen) { setOpenedKeys(new Set()); setSkippedKeys(new Set()); }
  }, [isOpen]);

  useModalScrollLock(isOpen && absentees.length > 0);
  useManagerAttendanceAbsenteeDialogA11y(isOpen && absentees.length > 0, dialogRef, onClose);

  if (!isOpen || absentees.length === 0) return null;

  const personalize = (template: string, item: ManagerAttendanceAbsenteeReportSampleAbsentee) =>
    template
      .replace(/{name}/gi, item.name)
      .replace(/{smartId}/gi, item.smartId)
      .replace(/{shift}/gi, item.shift)
      .replace(/{daysAbsent}/gi, String(item.daysAbsent))
      .replace(/{lastSeen}/gi, item.lastSeen);

  const handleSendSingle = (item: ManagerAttendanceAbsenteeReportSampleAbsentee) => {
    const rawMsg = personalize(activeTemplate, item);
    const url = buildSafeWhatsAppUrl(item.parentPhone, rawMsg);
    if (!url) {
      setSkippedKeys((prev) => new Set(prev).add(item.smartId));
      toast.error(tUi('toast_no_phone', { name: item.name }), {
        id: `absentee-whatsapp-nophone-${item.smartId}`,
      });
      return;
    }
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({ recipientPhone: item.parentPhone, messageContent: rawMsg, messageType: 'absentee' });

    setOpenedKeys((prev) => new Set(prev).add(item.smartId));
    toast.success(
      tUi('toast_whatsapp_opened', { name: item.name, phone: maskAbsenteePhone(item.parentPhone) }),
      { id: `absentee-whatsapp-single-${item.smartId}` },
    );
  };

  const invalidKeys = new Set(
    absentees.filter((a) => !isValidWhatsAppPhone(a.parentPhone) || skippedKeys.has(a.smartId)).map((a) => a.smartId),
  );
  const actionableAbsentees = absentees.filter((a) => !invalidKeys.has(a.smartId));
  const openedCount = actionableAbsentees.filter((a) => openedKeys.has(a.smartId)).length;
  const skippedCount = invalidKeys.size;
  const totalActionable = actionableAbsentees.length;
  const progressPct = totalActionable === 0 ? 100 : Math.min(100, Math.max(0, Math.round((openedCount / totalActionable) * 100)));
  const isComplete = openedCount === totalActionable;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-absentee-whatsapp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-dialog flex flex-col max-h-[90vh] overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-surface gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-success text-on-success flex items-center justify-center shadow-card shrink-0">
              <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="bulk-absentee-whatsapp-title" className="text-base font-bold text-text-primary">
                  {tUi('bulk_modal_title')}
                </h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-success text-on-success">
                  {tUi('students_count_badge', { count: absentees.length })}
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">{tUi('bulk_modal_subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors shrink-0"
            aria-label={tUi('close_dialog')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className="p-3.5 rounded-xl bg-surface border border-border flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
                {tUi('bulk_progress_label')}
              </span>
              <span className="text-sm font-bold text-text-primary">
                {tUi('bulk_progress_count', { opened: openedCount, total: totalActionable, pct: progressPct })}
                {skippedCount > 0 ? ` (${skippedCount} skipped — no valid phone)` : ''}
              </span>
            </div>
            <div className="w-32 bg-surface-highlight rounded-full h-2.5 overflow-hidden border border-border shrink-0" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
              <div className={`bg-success h-2.5 rounded-full motion-safe:transition-all ${progressWidthClass(progressPct)}`} />
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-text-secondary block mb-1.5">
              {tUi('choose_template')}
            </span>
            <div className="flex flex-wrap gap-2">
              {templates.map((tmpl) => (
                <button
                  type="button"
                  key={tmpl.id}
                  onClick={() => setSelectedTemplate(tmpl.text)}
                  className={`min-h-11 px-3 py-1.5 text-xs rounded-lg border motion-safe:transition-colors cursor-pointer ${
                    activeTemplate === tmpl.text
                      ? 'bg-primary text-on-primary border-primary font-semibold'
                      : 'bg-surface border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tmpl.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="absentee-template" className="text-xs font-semibold text-text-secondary block mb-1">
              {tUi('message_template_label')}
            </label>
            <textarea
              maxLength={MANAGER_ATTENDANCE_ABSENTEE_LIMITS.TEMPLATE_MAX}
              id="absentee-template"
              name="absenteeTemplate"
              rows={3}
              value={activeTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-border bg-surface text-text-primary focus:outline-none focus:ring-2 focus:ring-border-focus"
            />
          </div>

          <div className="border border-border rounded-xl divide-y divide-border overflow-hidden bg-surface max-h-60 overflow-y-auto">
            {absentees.map((item) => {
              const isOpened = openedKeys.has(item.smartId);
              const isCritical = item.daysAbsent >= MANAGER_ATTENDANCE_ABSENTEE_LIMITS.CRITICAL_DAYS;
              return (
                <div
                  key={item.smartId}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-surface-hover motion-safe:transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-text-primary leading-tight truncate">{item.name}</p>
                    <p className="text-xs text-text-secondary mt-0.5 break-words">
                      <span className="font-mono">{item.smartId}</span> · {item.shift} ·{' '}
                      <span className={isCritical ? 'text-danger-text font-semibold' : 'text-warning-text font-semibold'}>
                        {item.daysAbsent} {tUi('days')}
                      </span>{' '}
                      · {maskAbsenteePhone(item.parentPhone)}
                    </p>
                  </div>

                  {invalidKeys.has(item.smartId) ? (
                    <span className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-warning-bg text-warning-text border border-warning shrink-0">
                      <span>No Valid Phone — Skipped</span>
                    </span>
                  ) : isOpened ? (
                    <span className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success text-on-success shadow-card shrink-0">
                      <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{tUi('alert_notified')}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendSingle(item)}
                      className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-opacity cursor-pointer shrink-0"
                    >
                      <Send size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{tUi('send_whatsapp_btn')}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 px-5 py-4 border-t border-border bg-surface">
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <ShieldCheck size={14} strokeWidth={2} className="text-success-text" aria-hidden="true" />
            <span>{tUi('bulk_click_to_chat_hint')}</span>
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            >
              {tUi('close')}
            </button>
            {isComplete && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void onComplete()}
                className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-opacity cursor-pointer disabled:opacity-50"
              >
                {tUi('bulk_complete_btn')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
