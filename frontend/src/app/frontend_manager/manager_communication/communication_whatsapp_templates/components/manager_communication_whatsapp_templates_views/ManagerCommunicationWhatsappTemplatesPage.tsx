'use client';

import { AlertCircle, Save, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { ManagerCommunicationWhatsappTemplatesLoadingState } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/ManagerCommunicationWhatsappTemplatesLoadingState';
import '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_styles/ManagerCommunicationWhatsappTemplatesManager_whatsapp_templates.css';
import {
  TEMPLATE_CONFIGS,
  VARIABLE_CHIP_CONFIGS,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesConfig';
import { ManagerCommunicationWhatsappTemplatesHeader } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesHeader';
import { ManagerCommunicationWhatsappTemplatesSidebar } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesSidebar';
import { ManagerCommunicationWhatsappTemplatesTestModal } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesTestModal';
import { ManagerCommunicationWhatsappTemplatesVariablePreview } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesVariablePreview';
import { MANAGER_COMMUNICATION_TEMPLATE_VARIABLES } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import { useManagerCommunicationWhatsappTemplatesData } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/hooks/useManagerCommunicationWhatsappTemplatesData';
import type {
  ManagerCommunicationWhatsappTemplatesRouteQueryProps,
  Template,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { renderDefaultTemplatePreview } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesPreviewHelpers';

const VARS = MANAGER_COMMUNICATION_TEMPLATE_VARIABLES;
const MAX_CHARS = 1024;

export default function ManagerCommunicationWhatsappTemplatesPage(_routeQuery: ManagerCommunicationWhatsappTemplatesRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_whatsapp_templates.ui');

  const templateLabel = (template: Template) => {
    const keyMap: Record<string, string> = {
      welcome: 'template_label_welcome_message',
      fee_reminder: 'template_label_fee_reminder',
      renewal: 'template_label_renewal_alert',
      receipt: 'template_label_payment_receipt',
      notice: 'template_label_notice_broadcast',
      absentee: 'template_label_absentee_parent_alert',
      ptp: 'template_label_ptp_payment_reminder',
    };
    const lookupKey = template.templateKey ?? template.id;
    return keyMap[lookupKey] ? tManagerUi(keyMap[lookupKey]) : template.label;
  };

  const {
    templates,
    setTemplates,
    saveTemplate,
    sendTest,
    isSaving,
    isSendingTest,
    isLoading,
    error,
    refetch,
  } = useManagerCommunicationWhatsappTemplatesData();
  const [activeId, setActiveId] = useState('welcome');
  const [showTest, setShowTest] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const focusTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
  }, []);

  const active = templates.find((t) => t.id === activeId || t.templateKey === activeId) || templates[0];
  const effectiveActiveId = active?.id ?? activeId;
  const charCount = active?.body?.length ?? 0;
  const activeConfig = TEMPLATE_CONFIGS[active?.templateKey ?? active?.id ?? 'welcome'] || TEMPLATE_CONFIGS.welcome;

  const updateBody = (body: string) =>
    setTemplates((prev) => prev.map((t) => (t.id === effectiveActiveId ? { ...t, body } : t)));

  const insertVar = (v: string) => {
    if (!active) return;
    const el = textareaRef.current;
    if (!el) {
      if (active.body.length + v.length <= MAX_CHARS) updateBody(active.body + v);
      return;
    }
    const [start, end] = [el.selectionStart, el.selectionEnd];
    const nextBody = active.body.slice(0, start) + v + active.body.slice(end);
    if (nextBody.length > MAX_CHARS) return;
    updateBody(nextBody);
    if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null; el.focus(); el.setSelectionRange(start + v.length, start + v.length);
    }, 0);
  };

  const [toastFeedback, setToastFeedback] = useState<string | null>(null);

  const handleSave = async () => {
    if (!active || isSaving) return;
    try {
      await saveTemplate({
        id: active.id,
        body: active.body,
        title: active.label || undefined,
      });
    } catch {
      return;
    }
    toast.success(`Template "${templateLabel(active)}" saved successfully!`, { id: 'manager-wa-tpl-save' });
    setToastFeedback(`Template "${templateLabel(active)}" saved successfully!`);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => { setToastFeedback(null); toastTimerRef.current = null; }, 4000);
  };

  const handleTest = async () => {
    if (!active || isSendingTest) return;
    const clean = testPhone.replace(/\D/g, '');
    if (clean.length !== 10 || !/^[6-9]\d{9}$/.test(clean)) {
      toast.error('Please enter a valid 10-digit mobile number.', { id: 'manager-wa-tpl-test-err' });
      return;
    }
    try {
      await sendTest({
        id: active.id,
        phone: clean,
        renderedMessage: renderDefaultTemplatePreview(active.body ?? ''),
      });
    } catch {
      return;
    }
    toast.success(`Test WhatsApp template message dispatched to +91 ${clean}!`, { id: 'manager-wa-tpl-test-ok' });
    setShowTest(false);
    setTestPhone('');
  };

  if (isLoading && templates.length === 0) {
    return <ManagerCommunicationWhatsappTemplatesLoadingState />;
  }

  if (error && templates.length === 0) {
    return (
      <div className="mgr-page-animate relative pb-12 space-y-6 max-w-7xl mx-auto" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
        <div className="rounded-xl border border-danger-border bg-danger-bg/60 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-danger-text">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-3 py-1 rounded-lg border border-border bg-card text-xs font-semibold text-primary hover:bg-surface-hover cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!active) {
    return (
      <div className="mgr-page-animate relative pb-12 space-y-6 max-w-7xl mx-auto" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-text-secondary">No WhatsApp templates available.</div>
      </div>
    );
  }

  return (
    <div
      className="mgr-page-animate relative pb-12 space-y-6 max-w-7xl mx-auto"
      data-route-view={_routeQuery.view}
      data-route-id={_routeQuery.id}
    >
      <ManagerCommunicationWhatsappTemplatesHeader
        toastFeedback={toastFeedback}
        onOpenTestModal={() => setShowTest(true)}
        onSave={() => void handleSave()}
        isSaving={isSaving}
      />

      {/* Master-Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <ManagerCommunicationWhatsappTemplatesSidebar
          templates={templates}
          activeId={effectiveActiveId}
          setActiveId={setActiveId}
          templateConfigs={TEMPLATE_CONFIGS}
          templateLabel={templateLabel}
        />

        {/* Right Column: Template Editor & Live Preview */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-6">
          <div className="mgr-card p-6 border border-border space-y-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${activeConfig.iconBox}`}>
                  {activeConfig.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-bold text-text-primary">
                      {templateLabel(active)}
                    </h2>
                    <span className={`text-micro font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${activeConfig.badge}`}>
                      {activeConfig.conditionTag}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">{activeConfig.conditionDesc}</p>
                </div>
              </div>
            </div>

            {/* Message Body Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="whatsapp-template-body-input" className="text-xs font-semibold text-text-primary">
                  {tManagerUi('message_body')}
                </label>
                <span className={`text-xs font-mono font-medium ${charCount > MAX_CHARS * 0.9 ? 'text-warning font-bold' : 'text-text-secondary'}`}>
                  {charCount} / {MAX_CHARS} {tManagerUi('characters')}
                </span>
              </div>
              <textarea
                id="whatsapp-template-body-input"
                ref={textareaRef}
                className="mgr-input h-36 text-sm leading-relaxed rounded-xl font-sans resize-none py-3 px-3.5 w-full bg-surface border border-border focus:border-primary"
                rows={5}
                value={active.body}
                onChange={(e) => updateBody(e.target.value)}
                maxLength={MAX_CHARS}
                placeholder="Type WhatsApp message template body..."
              />
            </div>

            {/* Variable Chips Inserter */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-text-primary" id="manager-whatsapp-template-variables-label">
                  {tManagerUi('insert_variable')}
                </p>
                <span className="text-micro text-text-secondary">Click any chip to insert at cursor</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {VARS.map((v) => {
                  const style = VARIABLE_CHIP_CONFIGS[v] || {
                    bg: 'bg-primary-subtle', text: 'text-text-primary', border: 'border-border', hover: 'hover:bg-surface-hover hover:border-primary', title: v,
                  };
                  return (
                    <button
                      type="button"
                      key={v}
                      onClick={() => insertVar(v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold motion-safe:transition-all motion-safe:duration-fast cursor-pointer shadow-xs border ${style.bg} ${style.text} ${style.border} ${style.hover} active:scale-95`}
                      title={`Click to insert ${v} (${style.title})`}
                    >
                      <span className="font-bold opacity-80">+</span>
                      <span>{v}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="pt-4 border-t border-border flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowTest(true)}
                className="mgr-btn-outline inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold py-2.5 px-4 rounded-xl cursor-pointer hover:bg-success-bg hover:text-success hover:border-success motion-safe:transition-all w-full sm:w-auto"
              >
                <Send size={13} className="text-success" />
                <span>{tManagerUi('send_test')}</span>
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSave()}
                className="mgr-btn-primary inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold py-2.5 px-6 rounded-xl shadow-sm cursor-pointer motion-safe:transition-all w-full sm:w-auto disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Save size={13} />
                <span>{isSaving ? 'Saving...' : 'Save Template'}</span>
              </button>
            </div>
          </div>

          <ManagerCommunicationWhatsappTemplatesVariablePreview
            body={active.body}
            onUpdateBody={updateBody}
          />
        </div>
      </div>

      <ManagerCommunicationWhatsappTemplatesTestModal
        isOpen={showTest}
        onClose={() => setShowTest(false)}
        activeTemplate={active}
        templateLabel={templateLabel(active)}
        testPhone={testPhone}
        setTestPhone={setTestPhone}
        onSendTest={handleTest}
        previewText={renderDefaultTemplatePreview(active?.body ?? '')}
        tManagerUi={tManagerUi}
      />
    </div>
  );
}
