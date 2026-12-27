'use client';
// RESPONSIBILITY: Accessible A4 noticeboard flyer modal with focus trap, scroll lock, safe copy, and print trigger.

import { ManagerCommunicationNotificationCenterFlyerPreview } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerPreview';
import { ManagerCommunicationNotificationCenterFlyerSidebar } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerSidebar';
import {
  NOTICEBOARD_PRESET_TEMPLATES,
  type NoticeboardTemplate,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerTemplates';
import { useManagerNotificationCenterDialogFocus } from '@/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterDialogFocus';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Check, Copy, FileText, Printer, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export interface ManagerCommunicationNotificationCenterFlyerModalProps {
  isOpen: boolean;
  onClose: () => void;
  branchName?: string;
  branchCode?: string;
  customDraftTitle?: string;
  customDraftBody?: string;
}

export function ManagerCommunicationNotificationCenterFlyerModal({
  isOpen,
  onClose,
  branchName = 'Branch Noticeboard',
  branchCode = 'BRANCH',
  customDraftTitle,
  customDraftBody,
}: ManagerCommunicationNotificationCenterFlyerModalProps) {
  const tUi = useTranslations('manager.manager_notification_center.ui');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const printTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(NOTICEBOARD_PRESET_TEMPLATES[0].id);
  const [noticeTitle, setNoticeTitle] = useState(customDraftTitle || NOTICEBOARD_PRESET_TEMPLATES[0].title);
  const [noticeSubtitle, setNoticeSubtitle] = useState(NOTICEBOARD_PRESET_TEMPLATES[0].subtitle);
  const [noticeCategory, setNoticeCategory] = useState(NOTICEBOARD_PRESET_TEMPLATES[0].category);
  const [noticeBody, setNoticeBody] = useState(customDraftBody || NOTICEBOARD_PRESET_TEMPLATES[0].body);
  const [effectiveDates, setEffectiveDates] = useState(NOTICEBOARD_PRESET_TEMPLATES[0].effectiveDates);
  const [reopenTime, setReopenTime] = useState(NOTICEBOARD_PRESET_TEMPLATES[0].reopenTime);
  const [instructions, setInstructions] = useState<string[]>(NOTICEBOARD_PRESET_TEMPLATES[0].instructions);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [copied, setCopied] = useState(false);

  useModalScrollLock(isOpen);
  useManagerNotificationCenterDialogFocus(dialogRef, onClose, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    if (typeof customDraftTitle === 'string' && customDraftTitle.trim()) {
      setNoticeTitle(customDraftTitle);
    }
    if (typeof customDraftBody === 'string' && customDraftBody.trim()) {
      setNoticeBody(customDraftBody);
    }
  }, [isOpen, customDraftTitle, customDraftBody]);

  useEffect(() => () => {
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
  }, []);

  if (!isOpen) return null;

  const handleSelectTemplate = (tmpl: NoticeboardTemplate) => {
    setSelectedTemplateId(tmpl.id);
    setNoticeCategory(tmpl.category);
    setNoticeTitle(tmpl.title);
    setNoticeSubtitle(tmpl.subtitle);
    setNoticeBody(tmpl.body);
    setEffectiveDates(tmpl.effectiveDates);
    setReopenTime(tmpl.reopenTime);
    setInstructions(tmpl.instructions);
    setIsCustomizing(false);
  };

  const handlePrintFlyer = () => {
    toast.info(tUi('toast_flyer_printing'), { id: 'manager-flyer-print' });
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
    printTimerRef.current = window.setTimeout(() => {
      printTimerRef.current = null;
      window.print();
    }, 150);
  };

  const handleCopyNotice = async () => {
    const text = [
      `${branchName} [${branchCode}]`,
      noticeCategory,
      noticeTitle,
      noticeSubtitle,
      '',
      noticeBody,
      '',
      `${tUi('flyer_effective_label')} ${effectiveDates}`,
      `${tUi('flyer_reopen_label')} ${reopenTime}`,
      '',
      tUi('flyer_instructions_heading'),
      ...instructions.map((inst, i) => `${i + 1}. ${inst}`),
      '',
      `${tUi('flyer_by_order_label')} ${tUi('flyer_branch_manager_label')}`,
    ].join('\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('CLIPBOARD_UNAVAILABLE');
      }
      setCopied(true);
      toast.success(tUi('toast_flyer_copied'), { id: 'manager-flyer-copy' });
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      toast.error(tUi('toast_copy_failed'), { id: 'manager-flyer-copy-error' });
    }
  };

  const safeLocale = locale.toLowerCase().startsWith('hi') ? 'hi-IN' : 'en-US';
  const currentDate = new Intl.DateTimeFormat(safeLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());
  const noticeRefNo = `${branchCode}-${new Date().getFullYear()}`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-overlay overflow-y-auto print:static print:inset-auto print:p-0 print:bg-transparent print:overflow-visible"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="flyer-modal-title"
        className="relative w-full max-w-5xl rounded-2xl border border-border bg-card text-text-primary shadow-dialog overflow-hidden my-auto flex flex-col max-h-[92vh] print:max-w-none print:max-h-none print:border-0 print:shadow-none print:rounded-none print:overflow-visible"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-surface shrink-0 gap-3 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-warning-bg text-warning-text flex items-center justify-center border border-warning shrink-0">
              <FileText size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="flyer-modal-title" className="text-base font-bold text-text-primary">
                  {tUi('flyer_modal_title')}
                </h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-success-bg text-success-text border border-success">
                  {tUi('flyer_printable_badge')}
                </span>
              </div>
              <p className="text-xs text-text-secondary truncate">{tUi('flyer_modal_subtitle')}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tUi('close')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:block print:p-0 print:overflow-visible">
          <ManagerCommunicationNotificationCenterFlyerSidebar
            selectedTemplateId={selectedTemplateId}
            onSelectTemplate={handleSelectTemplate}
            isCustomizing={isCustomizing}
            onToggleCustomizing={() => setIsCustomizing(!isCustomizing)}
            noticeTitle={noticeTitle}
            onNoticeTitleChange={setNoticeTitle}
            noticeCategory={noticeCategory}
            onNoticeCategoryChange={setNoticeCategory}
            effectiveDates={effectiveDates}
            onEffectiveDatesChange={setEffectiveDates}
            reopenTime={reopenTime}
            onReopenTimeChange={setReopenTime}
            noticeBody={noticeBody}
            onNoticeBodyChange={setNoticeBody}
          />

          <ManagerCommunicationNotificationCenterFlyerPreview
            branchName={branchName}
            branchCode={branchCode}
            noticeRefNo={noticeRefNo}
            currentDate={currentDate}
            noticeCategory={noticeCategory}
            noticeTitle={noticeTitle}
            noticeSubtitle={noticeSubtitle}
            noticeBody={noticeBody}
            effectiveDates={effectiveDates}
            reopenTime={reopenTime}
            instructions={instructions}
            templateKey={selectedTemplateId}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-border bg-surface shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => void handleCopyNotice()}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-3.5 py-2 rounded-xl font-semibold text-text-primary bg-card border border-border hover:bg-surface-hover hover:border-border-focus cursor-pointer text-xs"
          >
            {copied ? (
              <Check size={13} className="text-success-text" aria-hidden="true" />
            ) : (
              <Copy size={13} aria-hidden="true" />
            )}
            <span>{copied ? tUi('flyer_copied_btn') : tUi('flyer_copy_btn')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="inline-flex items-center justify-center gap-2 min-h-11 px-3.5 py-2 rounded-xl font-semibold text-text-primary bg-card border border-border hover:bg-surface-hover hover:border-border-focus cursor-pointer text-xs">
              {tUi('close')}
            </button>
            <button type="button" onClick={handlePrintFlyer} className="inline-flex items-center justify-center gap-2 min-h-11 py-2.5 rounded-xl font-semibold text-on-primary bg-primary border border-primary hover:opacity-90 cursor-pointer text-xs px-5">
              <Printer size={14} aria-hidden="true" />
              <span>{tUi('flyer_print_btn')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
