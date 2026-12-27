'use client';
// RESPONSIBILITY: Extracted WhatsApp template body editor card with variable chips, char counter, and actions.

import {
  resolveDispatchBadgeKeys,
  VARIABLE_CHIP_CONFIGS,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesConfig';
import {
  MANAGER_COMMUNICATION_TEMPLATE_VARIABLES,
  MANAGER_WHATSAPP_TEMPLATES_LIMITS,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesConstants';
import type {
  Template,
  TemplateMeta,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/types/ManagerCommunicationWhatsappTemplatesComponentTypes';
import { RotateCcw, Save, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';

interface ManagerCommunicationWhatsappTemplatesEditorCardProps {
  active: Template;
  draftBody: string;
  activeConfig: TemplateMeta;
  label: string;
  textareaRef: RefObject<HTMLTextAreaElement>;
  isSaving: boolean;
  isResettingDefault?: boolean;
  isDirty?: boolean;
  canEdit?: boolean;
  onBodyChange: (body: string) => void;
  onInsertVar: (variable: string) => void;
  onResetDraft?: () => void;
  onResetDefault?: () => void;
  onOpenTest: () => void;
  onSave: () => void;
}

export function ManagerCommunicationWhatsappTemplatesEditorCard({
  active,
  draftBody,
  activeConfig,
  label,
  textareaRef,
  isSaving,
  isResettingDefault = false,
  isDirty = false,
  canEdit = true,
  onBodyChange,
  onInsertVar,
  onResetDraft,
  onResetDefault,
  onOpenTest,
  onSave,
}: ManagerCommunicationWhatsappTemplatesEditorCardProps) {
  const tUi = useTranslations('manager.manager_whatsapp_templates.ui');
  const maxChars = MANAGER_WHATSAPP_TEMPLATES_LIMITS.BODY_MAX;
  const charCount = draftBody.length;
  const dispatchKeys = resolveDispatchBadgeKeys(active.dispatchChannel);
  const dispatchMeta = { tag: tUi(dispatchKeys.tagKey), desc: tUi(dispatchKeys.descKey) };

  return (
    <div data-testid="manager_whatsapp_templates-editor-card" className="rounded-2xl bg-card p-5 sm:p-6 border border-border space-y-5 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${activeConfig.iconBox}`}>
            {activeConfig.icon}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-text-primary truncate">{label}</h2>
              <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${activeConfig.badge}`}>
                {dispatchMeta.tag}
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">{dispatchMeta.desc}</p>
          </div>
        </div>
      </div>

      {!canEdit ? (
        <div role="status" data-testid="manager_whatsapp_templates-readonly-notice" className="rounded-xl border border-warning bg-warning-bg px-3.5 py-2.5 text-xs text-warning-text font-medium">
          {tUi('read_only_branch_manager_notice')}
        </div>
      ) : (
        <div role="note" className="rounded-xl border border-info bg-info-bg px-3.5 py-2.5 text-xs text-info-text font-medium">
          {tUi('library_wide_edit_notice')}
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="whatsapp-template-body-input" className="text-xs font-semibold text-text-primary">
            {tUi('message_body')}
          </label>
          <span
            className={`text-xs font-mono font-medium ${
              charCount > maxChars * 0.9 ? 'text-warning-text font-bold' : 'text-text-secondary'
            }`}
          >
            {charCount} / {maxChars} {tUi('characters')}
          </span>
        </div>
        <textarea
          id="whatsapp-template-body-input"
          name="templateBody"
          data-testid="manager_whatsapp_templates-editor-body"
          ref={textareaRef}
          readOnly={!canEdit}
          className="w-full min-h-11 h-36 px-3 py-3 rounded-xl border border-border bg-surface text-sm text-text-primary outline-none focus:border-border-focus leading-relaxed font-sans resize-none read-only:opacity-80"
          rows={5}
          value={draftBody}
          onChange={(e) => onBodyChange(e.target.value)}
          maxLength={maxChars}
          placeholder={tUi('body_placeholder')}
        />
      </div>

      <div className="space-y-2 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-text-primary" id="manager-whatsapp-template-variables-label">
            {tUi('insert_variable')}
          </p>
          <span className="text-xs text-text-secondary">{tUi('insert_variable_hint')}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {MANAGER_COMMUNICATION_TEMPLATE_VARIABLES.map((v) => {
            const style = VARIABLE_CHIP_CONFIGS[v] || {
              bg: 'bg-surface',
              text: 'text-text-primary',
              border: 'border-border',
              hover: 'hover:border-border-focus',
              title: v,
            };
            return (
              <button
                type="button"
                key={v}
                disabled={!canEdit}
                data-testid={`manager_whatsapp_templates-var-chip-${v.slice(1, -1)}`}
                onClick={() => onInsertVar(v)}
                className={`inline-flex min-h-11 items-center gap-1.5 px-3 rounded-xl text-xs font-mono font-semibold motion-safe:transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border ${style.bg} ${style.text} ${style.border} ${style.hover}`}
                title={tUi('insert_chip_title', { variable: v, label: style.title })}
              >
                <span className="font-bold opacity-80" aria-hidden="true">+</span>
                <span>{v}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-4 border-t border-border flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
        {onResetDefault && (
          <button
            type="button"
            data-testid="manager_whatsapp_templates-editor-reset-default-btn"
            disabled={!canEdit || isSaving || isResettingDefault}
            title={canEdit ? tUi('reset_default_tooltip') : tUi('reset_default_admin_only_tooltip')}
            onClick={onResetDefault}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-warning bg-warning-bg text-xs sm:text-sm font-semibold text-warning-text hover:opacity-90 motion-safe:transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto sm:mr-auto"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{isResettingDefault ? tUi('resetting_default_btn') : tUi('reset_default_btn')}</span>
          </button>
        )}
        {canEdit && isDirty && onResetDraft && (
          <button
            type="button"
            data-testid="manager_whatsapp_templates-editor-reset-btn"
            disabled={isSaving || isResettingDefault}
            onClick={onResetDraft}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs sm:text-sm font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer disabled:opacity-55 w-full sm:w-auto"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{tUi('reset_draft_btn')}</span>
          </button>
        )}
        <button
          type="button"
          data-testid="manager_whatsapp_templates-editor-test-btn"
          onClick={onOpenTest}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs sm:text-sm font-semibold text-text-primary hover:bg-success-bg hover:text-success-text hover:border-success motion-safe:transition-colors cursor-pointer w-full sm:w-auto"
        >
          <Send size={13} className="text-success-text" aria-hidden="true" />
          <span>{tUi('send_test')}</span>
        </button>
        <button
          type="button"
          data-testid="manager_whatsapp_templates-editor-save-btn"
          disabled={isSaving || !canEdit}
          onClick={onSave}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 px-6 py-2 rounded-xl border border-primary bg-primary text-xs sm:text-sm font-semibold text-on-primary hover:opacity-95 disabled:opacity-55 disabled:cursor-not-allowed motion-safe:transition-opacity cursor-pointer w-full sm:w-auto"
        >
          <Save size={13} aria-hidden="true" />
          <span>{isSaving ? tUi('saving_btn') : tUi('save_template_btn')}</span>
        </button>
      </div>
    </div>
  );
}
