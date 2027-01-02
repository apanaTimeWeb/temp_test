'use client';
// RESPONSIBILITY: Top-level WhatsApp templates workspace with local draft state (no TQ cache wipe), optimistic locking, RBAC parity, and test modal.

import { ManagerCommunicationWhatsappTemplatesLoadingState } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/ManagerCommunicationWhatsappTemplatesLoadingState';
import { TEMPLATE_CONFIGS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesConfig';
import { ManagerCommunicationWhatsappTemplatesEditorCard } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesEditorCard';
import { ManagerCommunicationWhatsappTemplatesHeader } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesHeader';
import { ManagerCommunicationWhatsappTemplatesHubNav } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesHubNav';
import { ManagerCommunicationWhatsappTemplatesResetModal } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesResetModal';
import { ManagerCommunicationWhatsappTemplatesSectionErrorBoundary } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesSectionErrorBoundary';
import { ManagerCommunicationWhatsappTemplatesSidebar } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesSidebar';
import { ManagerCommunicationWhatsappTemplatesTestModal } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesTestModal';
import { ManagerCommunicationWhatsappTemplatesVariablePreview } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesVariablePreview';
import {
  MANAGER_WHATSAPP_TEMPLATES_LIMITS,
  MANAGER_WHATSAPP_TEMPLATES_PHONE_REGEX,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import { useManagerCommunicationWhatsappTemplatesData } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/hooks/useManagerCommunicationWhatsappTemplatesData';
import type {
  ManagerCommunicationWhatsappTemplatesRouteQueryProps,
  Template,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { maskTemplatePhone } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesErrorHelpers';
import { renderDefaultTemplatePreview } from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesPreviewHelpers';
import { AlertCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

const TEMPLATE_LABEL_KEYS: Record<string, string> = {
  welcome: 'template_label_welcome_message',
  fee_reminder: 'template_label_fee_reminder',
  renewal: 'template_label_renewal_alert',
  receipt: 'template_label_payment_receipt',
  notice: 'template_label_notice_broadcast',
  absentee: 'template_label_absentee_parent_alert',
  ptp: 'template_label_ptp_payment_reminder',
};

export default function ManagerCommunicationWhatsappTemplatesPage(
  _routeQuery: ManagerCommunicationWhatsappTemplatesRouteQueryProps,
) {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');
  const tErrors = useTranslations('manager.manager_whatsapp_templates.errors');

  const templateLabel = (template: Template) => {
    const lookupKey = template.templateKey ?? template.id;
    return TEMPLATE_LABEL_KEYS[lookupKey] ? tUi(TEMPLATE_LABEL_KEYS[lookupKey]) : template.label;
  };

  const {
    templates,
    canEdit,
    saveTemplate,
    resetTemplateDefault,
    sendTest,
    isSaving,
    isResettingDefault,
    isSendingTest,
    isLoading,
    errorKey,
    errorMessage,
    refetch,
  } = useManagerCommunicationWhatsappTemplatesData();

  const [activeId, setActiveId] = useState('welcome');
  const [draftBodies, setDraftBodies] = useState<Record<string, string>>({});
  const [showTest, setShowTest] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetTarget, setResetTarget] = useState<{ id: string; expectedRevision: number } | null>(null);
  const [testPhone, setTestPhone] = useState('');
  const [toastFeedback, setToastFeedback] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const focusTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const hasDirtyDraft = Object.entries(draftBodies).some(([id, body]) => {
    const serverTpl = templates.find((t) => t.id === id);
    return serverTpl ? serverTpl.body !== body : false;
  });

  useEffect(() => {
    if (!hasDirtyDraft) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasDirtyDraft]);

  useEffect(() => () => {
    if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
  }, []);

  const active = templates.find((t) => t.id === activeId || t.templateKey === activeId) || templates[0];
  const effectiveActiveId = active?.id ?? activeId;
  const activeBody = active ? (draftBodies[active.id] ?? active.body) : '';
  const activeConfig = TEMPLATE_CONFIGS[active?.templateKey ?? active?.id ?? 'welcome'] || TEMPLATE_CONFIGS.welcome;

  const updateBody = (body: string) => {
    if (!canEdit || !active) return;
    setDraftBodies((prev) => ({ ...prev, [active.id]: body }));
  };

  const insertVar = (v: string) => {
    if (!canEdit || !active) return;
    const el = textareaRef.current;
    if (!el) {
      if (activeBody.length + v.length <= MANAGER_WHATSAPP_TEMPLATES_LIMITS.BODY_MAX) {
        updateBody(activeBody + v);
      }
      return;
    }
    const [start, end] = [el.selectionStart, el.selectionEnd];
    const nextBody = activeBody.slice(0, start) + v + activeBody.slice(end);
    if (nextBody.length > MANAGER_WHATSAPP_TEMPLATES_LIMITS.BODY_MAX) return;
    updateBody(nextBody);
    if (focusTimerRef.current !== null) window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => {
      focusTimerRef.current = null;
      el.focus();
      el.setSelectionRange(start + v.length, start + v.length);
    }, 0);
  };

  const handleSave = async () => {
    if (!canEdit || !active || isSaving) return;
    try {
      await saveTemplate({
        id: active.id,
        body: activeBody,
        title: active.label || undefined,
        expectedRevision: active.revision ?? 0,
      });
    } catch {
      return;
    }
    setDraftBodies((prev) => {
      const next = { ...prev };
      delete next[active.id];
      return next;
    });
    const msg = tUi('toast_template_saved', { name: templateLabel(active) });
    toast.success(msg, { id: 'manager-wa-tpl-save' });
    setToastFeedback(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastFeedback(null);
      toastTimerRef.current = null;
    }, 4000);
  };

  const handleResetDefaultConfirm = async () => {
    if (!canEdit || !active || isResettingDefault) return;
    const targetId = resetTarget?.id ?? active.id;
    const expectedRevision = resetTarget?.expectedRevision ?? active.revision ?? 0;
    try {
      await resetTemplateDefault({ id: targetId, expectedRevision });
    } catch {
      return;
    }
    setDraftBodies((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setShowResetConfirm(false);
    setResetTarget(null);
    const msg = tUi('toast_template_reset_default', { name: templateLabel(active) });
    toast.success(msg, { id: 'manager-wa-tpl-reset-default' });
    setToastFeedback(msg);
  };

  const handleTest = async () => {
    if (!active || isSendingTest) return;
    const clean = testPhone.replace(/\D/g, '');
    if (!MANAGER_WHATSAPP_TEMPLATES_PHONE_REGEX.test(clean)) {
      toast.error(tUi('toast_invalid_phone'), { id: 'manager-wa-tpl-test-err' });
      return;
    }
    let result: { providerStatus?: 'NOT_CONFIGURED' | 'QUEUED' };
    try {
      result = await sendTest({ id: active.id, phone: clean });
    } catch {
      return;
    }
    const toastMsg =
      result.providerStatus === 'NOT_CONFIGURED'
        ? tUi('toast_test_not_configured', { phone: maskTemplatePhone(clean) })
        : tUi('toast_test_sent', { phone: maskTemplatePhone(clean) });
    toast.success(toastMsg, { id: 'manager-wa-tpl-test-ok' });
    setShowTest(false);
    setTestPhone('');
  };

  if (isLoading && templates.length === 0) return <ManagerCommunicationWhatsappTemplatesLoadingState />;

  if (errorKey && templates.length === 0) {
    return (
      <div className="relative pb-12 space-y-6 max-w-7xl mx-auto" data-testid="manager_whatsapp_templates-error-state" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
        <ManagerCommunicationWhatsappTemplatesHubNav />
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-danger-text font-medium">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMessage || tErrors(errorKey)}</span>
          </div>
          <button type="button" data-testid="manager_whatsapp_templates-retry-btn" onClick={() => void refetch()} className="inline-flex min-h-11 items-center px-3.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer">
            {tErrors('RETRY')}
          </button>
        </div>
      </div>
    );
  }

  if (!active) {
    return (
      <div className="relative pb-12 space-y-6 max-w-7xl mx-auto" data-testid="manager_whatsapp_templates-empty-state" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
        <ManagerCommunicationWhatsappTemplatesHubNav />
        <div role="status" className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-text-secondary">
          {tUi('empty_templates')}
        </div>
      </div>
    );
  }

  return (
    <div className="relative pb-12 space-y-6 max-w-7xl mx-auto" data-testid="manager_whatsapp_templates-page" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
      <ManagerCommunicationWhatsappTemplatesHubNav />
      <ManagerCommunicationWhatsappTemplatesHeader toastFeedback={toastFeedback} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <ManagerCommunicationWhatsappTemplatesSidebar
          templates={templates}
          activeId={effectiveActiveId}
          setActiveId={setActiveId}
          templateConfigs={TEMPLATE_CONFIGS}
          templateLabel={templateLabel}
        />

        <div className="lg:col-span-8 xl:col-span-8 space-y-6">
          <ManagerCommunicationWhatsappTemplatesSectionErrorBoundary fallbackTitle={tErrors('MODULE_ERROR')} retryLabel={tErrors('RETRY')}>
            <ManagerCommunicationWhatsappTemplatesEditorCard
              active={active}
              draftBody={activeBody}
              activeConfig={activeConfig}
              label={templateLabel(active)}
              textareaRef={textareaRef}
              isSaving={isSaving}
              isResettingDefault={isResettingDefault}
              isDirty={activeBody !== active.body}
              canEdit={canEdit}
              onBodyChange={updateBody}
              onInsertVar={insertVar}
              onResetDraft={() => {
                setDraftBodies((prev) => {
                  const next = { ...prev };
                  delete next[active.id];
                  return next;
                });
              }}
              onResetDefault={() => {
                setResetTarget({ id: active.id, expectedRevision: active.revision ?? 0 });
                setShowResetConfirm(true);
              }}
              onOpenTest={() => setShowTest(true)}
              onSave={() => void handleSave()}
            />
            <ManagerCommunicationWhatsappTemplatesVariablePreview body={activeBody} onUpdateBody={canEdit ? updateBody : undefined} />
          </ManagerCommunicationWhatsappTemplatesSectionErrorBoundary>
        </div>
      </div>

      <ManagerCommunicationWhatsappTemplatesResetModal
        isOpen={showResetConfirm}
        templateLabel={templateLabel(active)}
        isResetting={isResettingDefault}
        onCancel={() => {
          setShowResetConfirm(false);
          setResetTarget(null);
        }}
        onConfirm={() => void handleResetDefaultConfirm()}
      />

      <ManagerCommunicationWhatsappTemplatesTestModal
        isOpen={showTest}
        onClose={() => setShowTest(false)}
        activeTemplate={active}
        templateLabel={templateLabel(active)}
        testPhone={testPhone}
        setTestPhone={setTestPhone}
        onSendTest={() => void handleTest()}
        isSending={isSendingTest}
        previewText={renderDefaultTemplatePreview(active.body ?? '')}
        tManagerUi={tUi}
      />
    </div>
  );
}
