'use client';

import { ManagerCommunicationNotificationCenterFlyerPreview } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerPreview';
import { ManagerCommunicationNotificationCenterFlyerSidebar } from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerSidebar';
import {
  NOTICEBOARD_PRESET_TEMPLATES,
  type NoticeboardTemplate,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerTemplates';
import { Check, Copy, FileText, Printer, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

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
  const printTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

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
    toast.info('Preparing official A4 noticeboard flyer for printing...', { id: 'manager-flyer-print' });
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
    printTimerRef.current = window.setTimeout(() => { printTimerRef.current = null; window.print(); }, 150);
  };

  const handleCopyNotice = () => {
    const text = [
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `🏛️ ${branchName} [${branchCode}]`,
      `📢 ${noticeCategory}`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `📌 ${noticeTitle}`,
      `ℹ️ ${noticeSubtitle}`,
      ``,
      `${noticeBody}`,
      ``,
      `📅 प्रभावी अवधि: ${effectiveDates}`,
      `⏰ पुनः संचालन समय: ${reopenTime}`,
      ``,
      `निर्देश:`,
      ...instructions.map((inst, i) => `${i + 1}. ${inst}`),
      ``,
      `आदेशानुसार: शाखा प्रबंधक / Branch Facility Manager`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopied(true);
    toast.success('Notice text copied to clipboard!', { id: 'manager-flyer-copy' });
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => { setCopied(false); copyTimerRef.current = null; }, 2000);
  };

  const currentDate = new Date().toLocaleDateString('hi-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const noticeRefNo = `SL-NOT-${branchCode}-${new Date().getFullYear()}-042`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-overlay-backdrop backdrop-blur-md overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="A4 Noticeboard Flyer Generator"
        className="relative w-full max-w-5xl rounded-2xl border border-border bg-card text-text-primary shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-surface shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-warning-bg text-warning flex items-center justify-center border border-warning">
              <FileText size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-text-primary">A4 Noticeboard Flyer Generator</h2>
                <span className="text-micro font-bold px-2 py-0.5 rounded-full bg-success-bg text-success border border-success">
                  Printable Notice
                </span>
              </div>
              <p className="text-xs text-text-secondary">
                फिजिकल नोटिस बोर्ड या शीशे पर लगाने के लिए सुंदर A4 साइज का नोटिस प्रिंट करें
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-border text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-border bg-surface shrink-0">
          <button
            type="button"
            onClick={handleCopyNotice}
            className="mgr-btn-outline inline-flex items-center gap-1.5 text-xs font-semibold py-2 px-3 rounded-xl cursor-pointer"
          >
            {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
            <span>{copied ? 'Copied!' : 'Copy Notice Text'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl border border-border text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrintFlyer}
              className="mgr-btn-primary inline-flex items-center gap-1.5 text-xs font-bold py-2 px-5 rounded-xl shadow-md cursor-pointer"
            >
              <Printer size={14} />
              <span>Print A4 Flyer (प्रिंट नोटिस)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
