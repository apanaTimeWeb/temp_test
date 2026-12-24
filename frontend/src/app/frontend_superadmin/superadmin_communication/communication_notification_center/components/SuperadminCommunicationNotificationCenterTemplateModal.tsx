'use client';
// RESPONSIBILITY: Template inspection and editor modal with channel previews (Email/SMS/WhatsApp) in Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNotificationCenterMain -> TemplateModal -> useUpdateTemplateMutation.

import { useEffect, useRef, useState } from 'react';
import {
  X,
  FileText,
  Mail,
  MessageSquare,
  PhoneCall,
  Save,
  CheckCircle2,
  Copy,
  Loader2,
} from 'lucide-react';
import { useSuperadminCommunicationNotificationCenterStore } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import { useUpdateTemplateMutation } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import type { NotificationChannel } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { createIdempotencyKey } from '@/lib/api';

export function SuperadminCommunicationNotificationCenterTemplateModal() {
  const { selectedTemplate, isTemplateModalOpen, setIsTemplateModalOpen } =
    useSuperadminCommunicationNotificationCenterStore();
  const updateMutation = useUpdateTemplateMutation();

  useModalScrollLock(isTemplateModalOpen);

  const [activeChannel, setActiveChannel] = useState<NotificationChannel>('EMAIL');
  const [emailSubject, setEmailSubject] = useState(selectedTemplate?.channelTemplates.email.subject ?? '');
  const [emailBody, setEmailBody] = useState(selectedTemplate?.channelTemplates.email.body ?? '');
  const [smsBody, setSmsBody] = useState(selectedTemplate?.channelTemplates.sms.body ?? '');
  const [whatsappBody, setWhatsappBody] = useState(selectedTemplate?.channelTemplates.whatsapp.body ?? '');
  const [copiedVar, setCopiedVar] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedTemplate) return;
    setActiveChannel('EMAIL');
    setEmailSubject(selectedTemplate.channelTemplates.email.subject ?? '');
    setEmailBody(selectedTemplate.channelTemplates.email.body ?? '');
    setSmsBody(selectedTemplate.channelTemplates.sms.body ?? '');
    setWhatsappBody(selectedTemplate.channelTemplates.whatsapp.body ?? '');
    idempotencyKeyRef.current = null;
  }, [selectedTemplate, isTemplateModalOpen]);

  useEffect(() => {
    if (!isTemplateModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsTemplateModalOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTemplateModalOpen, setIsTemplateModalOpen]);

  useEffect(() => () => { if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current); }, []);

  if (!isTemplateModalOpen || !selectedTemplate) return null;

  const handleCopyVar = (v: string) => {
    navigator.clipboard?.writeText(`{{${v}}}`);
    setCopiedVar(v);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedVar(null), 1500);
  };

  const handleSave = async () => {
    const idempotencyKey = idempotencyKeyRef.current ?? createIdempotencyKey();
    idempotencyKeyRef.current = idempotencyKey;
    try {
      await updateMutation.mutateAsync({
        id: selectedTemplate.id,
        payload: {
          category: selectedTemplate.category,
          name: selectedTemplate.name,
          description: selectedTemplate.description,
          defaultPriority: selectedTemplate.defaultPriority,
          supportedChannels: selectedTemplate.supportedChannels,
          variables: selectedTemplate.variables,
          active: selectedTemplate.active,
          channelTemplates: {
            ...selectedTemplate.channelTemplates,
            email: {
              ...selectedTemplate.channelTemplates.email,
              subject: emailSubject || selectedTemplate.channelTemplates.email.subject,
              body: emailBody || selectedTemplate.channelTemplates.email.body,
            },
            sms: {
              ...selectedTemplate.channelTemplates.sms,
              body: smsBody || selectedTemplate.channelTemplates.sms.body,
            },
            whatsapp: {
              ...selectedTemplate.channelTemplates.whatsapp,
              body: whatsappBody || selectedTemplate.channelTemplates.whatsapp.body,
            },
          },
        },
        idempotencyKey,
      });
      idempotencyKeyRef.current = null;
      setIsTemplateModalOpen(false);
    } catch {
      // Error surfaced via mutation onError toast
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setIsTemplateModalOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-modal-title"
        className="bg-overlay border border-border text-text-primary shadow-dialog rounded-3xl w-full max-w-2xl p-5 sm:p-7 relative space-y-4 max-h-[90vh] overflow-y-auto motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out"
        data-testid="template-detail-dialog"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-border">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-primary-subtle border border-border text-primary-text mt-0.5">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 id="template-modal-title" className="text-base sm:text-lg font-bold text-text-primary">
                {selectedTemplate.name}
              </h2>
              <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">{selectedTemplate.description}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(false)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close template dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Channel Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-surface border border-border">
          <button
            type="button"
            onClick={() => setActiveChannel('EMAIL')}
            className={`min-h-11 flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 motion-safe:transition-all cursor-pointer ${
              activeChannel === 'EMAIL'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <Mail className={`w-4 h-4 ${activeChannel === 'EMAIL' ? 'text-on-primary' : 'text-info-text'}`} />
            <span>Email</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveChannel('SMS')}
            className={`min-h-11 flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 motion-safe:transition-all cursor-pointer ${
              activeChannel === 'SMS'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <MessageSquare className={`w-4 h-4 ${activeChannel === 'SMS' ? 'text-on-primary' : 'text-success-text'}`} />
            <span>SMS</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveChannel('WHATSAPP')}
            className={`min-h-11 flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 motion-safe:transition-all cursor-pointer ${
              activeChannel === 'WHATSAPP'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
            }`}
          >
            <PhoneCall className={`w-4 h-4 ${activeChannel === 'WHATSAPP' ? 'text-on-primary' : 'text-primary-text'}`} />
            <span>WhatsApp</span>
          </button>
        </div>

        {/* Dynamic Variable Chips */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-text-secondary uppercase tracking-wider block">
            Click Variable Chip to Copy into Clipboard:
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {selectedTemplate.variables.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => handleCopyVar(v)}
                className="px-2.5 py-1 rounded-lg text-xs font-mono bg-primary-subtle hover:opacity-90 text-primary-text border border-border motion-safe:transition-all flex items-center gap-1 cursor-pointer"
              >
                <span>{`{{${v}}}`}</span>
                {copiedVar === v ? (
                  <CheckCircle2 className="w-3 h-3 text-success-text" />
                ) : (
                  <Copy className="w-3 h-3 text-text-secondary" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Active Channel Template Form */}
        {activeChannel === 'EMAIL' && (
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="tmpl-email-subject" className="text-xs font-bold text-text-secondary">Email Subject</label>
              <input id="tmpl-email-subject" name="emailSubject" maxLength={300}
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="min-h-11 w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs sm:text-sm text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tmpl-email-body" className="text-xs font-bold text-text-secondary">Email HTML / Plaintext Body</label>
              <textarea id="tmpl-email-body" name="emailBody" maxLength={4000}
                rows={5}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring font-mono leading-relaxed"
              />
            </div>
          </div>
        )}

        {activeChannel === 'SMS' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <span>DLT Template ID: <strong className="text-text-primary font-mono">{selectedTemplate.channelTemplates.sms.dltTemplateId ?? 'DLT-AUTO-REG'}</strong></span>
              <span>Length: <strong className="text-text-primary">{smsBody.length}</strong> chars (1 SMS unit)</span>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tmpl-sms-body" className="text-xs font-bold text-text-secondary">SMS Body (GSM 7-bit)</label>
              <textarea id="tmpl-sms-body" name="smsBody" maxLength={500}
                rows={4}
                value={smsBody}
                onChange={(e) => setSmsBody(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring font-mono leading-relaxed"
              />
            </div>
          </div>
        )}

        {activeChannel === 'WHATSAPP' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <span>Meta Name: <strong className="text-text-primary font-mono">{selectedTemplate.channelTemplates.whatsapp.metaTemplateName ?? 'lib_template_v1'}</strong></span>
              <span className="text-success-text font-bold bg-success-bg border border-border px-2.5 py-0.5 rounded-full text-xs">
                Meta Status: APPROVED
              </span>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tmpl-wa-body" className="text-xs font-bold text-text-secondary">WhatsApp Template Message</label>
              <textarea id="tmpl-wa-body" name="whatsappBody" maxLength={4000}
                rows={5}
                value={whatsappBody}
                onChange={(e) => setWhatsappBody(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-input border border-border text-xs text-text-primary focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-focus-ring font-mono leading-relaxed"
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-border flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(false)}
            className="min-h-11 px-4 py-2.5 rounded-xl bg-surface hover:bg-surface-hover text-text-secondary border border-border text-xs sm:text-sm font-semibold cursor-pointer motion-safe:transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={updateMutation.isPending}
            onClick={() => { void handleSave(); }}
            className="min-h-11 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-semibold text-xs sm:text-sm motion-safe:active:scale-95 motion-safe:transition-all flex items-center gap-2 cursor-pointer min-w-36 justify-center shadow-sm"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Template</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
