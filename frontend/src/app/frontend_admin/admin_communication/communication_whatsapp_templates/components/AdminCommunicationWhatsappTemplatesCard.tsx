'use client';

import { ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/constants/AdminCommunicationWhatsappTemplatesConstants';
import type { AdminCommunicationWhatsappTemplate } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/types/AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes';
import { resolveAdminWhatsappTemplateLabel } from '@/app/frontend_admin/admin_communication/communication_whatsapp_templates/utils/AdminCommunicationWhatsappTemplatesWhatsappPhoneUtils';
import { Clock, Copy, Edit2, FileText, Send, Server, Smartphone, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface AdminCommunicationWhatsappTemplatesCardProps {
  template: AdminCommunicationWhatsappTemplate;
  isSelected: boolean;
  onCopy: (body: string, label: string) => void;
  onEdit: (template: AdminCommunicationWhatsappTemplate) => void;
  onTest: (id: string) => void;
  onDelete?: (template: AdminCommunicationWhatsappTemplate) => void;
  formatPreview: (body: string) => string;
  libraryName?: string;
}

export function AdminCommunicationWhatsappTemplatesCard({
  template,
  isSelected,
  onCopy,
  onEdit,
  onTest,
  onDelete,
  formatPreview,
  libraryName = 'Library',
}: AdminCommunicationWhatsappTemplatesCardProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  const label = resolveAdminWhatsappTemplateLabel(template, t);
  const templatePreview = formatPreview(template.body);
  const isAutoApi = template.dispatchMode === 'auto_api_single';
  const tokenCount = (template.body.match(/\{\{\s*[a-zA-Z0-9_]+\s*\}\}|(?<!\{)\{\s*[a-zA-Z0-9_]+\s*\}(?!\})/g) ?? []).length;

  return (
    <div
      data-testid={`admin_communication-template-${template.id}`}
      className={`group flex flex-col justify-between rounded-2xl border motion-safe:transition-all motion-safe:duration-200 overflow-hidden bg-card ${
        isSelected ? 'border-success shadow-xl ring-1 ring-primary' : 'border-border hover:border-primary shadow-md'
      }`}
    >
      <div className="p-4 border-b border-border space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="text-xl p-2 rounded-xl bg-surface border border-border shrink-0" aria-hidden="true">{template.icon}</span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-text-primary flex items-center gap-1.5 break-words">
                <span>{label}</span>
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                {template.category && (
                  <span className="text-xs font-semibold text-success-text uppercase tracking-wider">
                    {template.category}
                  </span>
                )}
                {isAutoApi ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-info-text bg-info-bg border border-info px-1.5 py-0.5 rounded">
                    <Server size={10} className="text-info-text" aria-hidden="true" />
                    {t('WHATSAPP_DISPATCH_MODE_AUTO_TAG')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-success-text bg-success-bg border border-success px-1.5 py-0.5 rounded">
                    <Smartphone size={10} className="text-success-text" aria-hidden="true" />
                    {t('WHATSAPP_DISPATCH_MODE_MANUAL_TAG')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary bg-surface-highlight border border-border px-2 py-0.5 rounded-full shrink-0">
            {t('WHATSAPP_TEMPLATE_LOCAL_BADGE')}
          </span>
        </div>

        {template.triggerEvent && (
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <Clock size={12} className="text-text-secondary shrink-0" aria-hidden="true" />
            <span className="truncate">{t('WHATSAPP_TEMPLATE_TRIGGER_LABEL', { trigger: template.triggerEvent })}</span>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-inner">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-border text-xs text-text-secondary">
            <span className="font-semibold text-text-primary flex items-center gap-1 truncate">
              <FileText size={12} aria-hidden="true" />
              {libraryName}
            </span>
            <span className="font-mono text-text-secondary shrink-0">{t('WHATSAPP_TEMPLATE_PREVIEW_TAG')}</span>
          </div>

          <div className="max-h-60 overflow-y-auto pe-1 text-xs leading-relaxed text-text-primary">
            <p className="whitespace-pre-wrap font-sans break-words">{templatePreview}</p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-text-secondary pt-1">
          <span className="font-mono text-text-secondary">
            {t('WHATSAPP_TEMPLATE_CHARS_COUNT', { count: template.body.length, max: ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS })}
          </span>
          <span className="text-xs px-1.5 py-0.5 rounded-md bg-surface border border-border font-mono text-info-text">
            {tokenCount === 1
              ? t('WHATSAPP_TEMPLATE_TOKEN_ONE', { count: tokenCount })
              : t('WHATSAPP_TEMPLATE_TOKEN_MANY', { count: tokenCount })}
          </span>
        </div>
      </div>

      <div className="p-3 bg-surface border-t border-border flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          data-testid={`admin_communication-copy-template-${template.id}`}
          onClick={() => onCopy(template.body, label)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer"
          title={t('WHATSAPP_COPY_TEMPLATE')}
          aria-label={t('WHATSAPP_COPY_TEMPLATE')}
        >
          <Copy size={13} aria-hidden="true" />
          <span>{t('WHATSAPP_COPY_TEMPLATE')}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid={`admin_communication-edit-template-${template.id}`}
            onClick={() => onEdit(template)}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer"
            title={t('WHATSAPP_EDIT_TEMPLATE')}
          >
            <Edit2 size={13} />
            <span>{t('WHATSAPP_EDIT_SHORT')}</span>
          </button>
          {onDelete && (
            <button
              type="button"
              data-testid={`admin_communication-delete-template-${template.id}`}
              onClick={() => onDelete(template)}
              aria-label={t('WHATSAPP_DELETE_TEMPLATE')}
              title={t('WHATSAPP_DELETE_TEMPLATE')}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-danger bg-danger-bg text-danger-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          )}
          <button
            type="button"
            data-testid={`admin_communication-test-template-${template.id}`}
            onClick={() => onTest(template.id)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-success px-3.5 py-1.5 text-xs font-semibold text-on-success shadow-sm hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all cursor-pointer"
          >
            <Send size={13} aria-hidden="true" />
            <span>{t('WHATSAPP_TEST_DISPATCH')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
export default AdminCommunicationWhatsappTemplatesCard;
