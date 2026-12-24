'use client';

// RESPONSIBILITY: Renders the support ticket detail dialog for AdminSupportTicketsPanel.

import { fetchAdminSupportAttachmentBlob } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import type {
  LiveSupportTicketItem,
  SupportTicketPriority,
} from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportData';
import { Download } from 'lucide-react';
import { toast } from '@/lib/toast';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { resolveAdminSettingsSupportErrorMessage } from '@/app/frontend_admin/admin_settings/settings_support/utils/resolveAdminSettingsSupportErrorMessage';
import { displayValue } from '@/lib/display_value';
import { useTranslations } from 'next-intl';

interface AdminSettingsSupportTicketDetailDialogProps {
  open: boolean;
  activeDetailTicket: LiveSupportTicketItem | null;
  isDetailLoading: boolean;
  isDetailError: boolean;
  detailError: unknown;
  priorityBadgeMap: Record<
    SupportTicketPriority,
    { key: 'PRIORITY_CRITICAL' | 'PRIORITY_HIGH' | 'PRIORITY_MEDIUM' | 'PRIORITY_LOW'; cls: string }
  >;
  formatCategory: (rawCategory: string) => string;
  onClose: () => void;
  onRetry: () => void;
}

export function AdminSettingsSupportTicketDetailDialog({
  open,
  activeDetailTicket,
  isDetailLoading,
  isDetailError,
  detailError,
  priorityBadgeMap,
  formatCategory,
  onClose,
  onRetry,
}: AdminSettingsSupportTicketDetailDialogProps) {
  const t = useTranslations('ADMIN_SUPPORT');

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="space-y-4 rounded-2xl border border-border bg-overlay text-text-primary p-6 shadow-dialog max-w-lg">
        <DialogTitle className="text-base font-bold text-text-primary">
          {activeDetailTicket ? `#${activeDetailTicket.ticketCode || activeDetailTicket.id} — ${activeDetailTicket.subject}` : t('TICKET_DETAIL_TITLE')}
        </DialogTitle>
        <DialogDescription className="text-xs text-text-secondary">
          {t('TICKET_DETAIL_TITLE')}
        </DialogDescription>

        {isDetailLoading && !activeDetailTicket && (
          <div role="status" className="rounded-xl border border-border bg-surface-highlight p-4 text-xs text-text-secondary">
            {t('TICKET_DETAIL_LOADING')}
          </div>
        )}

        {isDetailError && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger bg-danger-bg p-3 text-xs text-danger-text">
            <span>{resolveAdminSettingsSupportErrorMessage(detailError, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: t('TICKET_DETAIL_ERROR') })}</span>
            <button type="button" onClick={onRetry} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 font-semibold">
              {t('RETRY')}
            </button>
          </div>
        )}

        {activeDetailTicket && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-surface-highlight p-4 text-xs">
            <div>
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_CATEGORY')}</dt>
              <dd className="mt-1 font-medium text-text-primary">{formatCategory(activeDetailTicket.category)}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_PRIORITY')}</dt>
              <dd className="mt-1 font-medium text-text-primary">{t(priorityBadgeMap[activeDetailTicket.priority].key)}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_CREATED_AT')}</dt>
              <dd className="mt-1 font-mono text-text-primary">{activeDetailTicket.date}</dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('ESCALATED_REFERENCE')}</dt>
              <dd className="mt-1 font-mono text-text-primary">{displayValue(activeDetailTicket.superadminTicketId)}</dd>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-border">
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('FIELD_DESCRIPTION')}</dt>
              <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-text-primary bg-card p-3 rounded-lg border border-border">
                {displayValue(activeDetailTicket.description)}
              </dd>
            </div>
            {activeDetailTicket.attachmentName && (
              <div className="sm:col-span-2 pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('ATTACHMENT_LABEL')}</dt>
                  <dd className="mt-0.5 truncate font-medium text-text-primary">{activeDetailTicket.attachmentName}</dd>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void fetchAdminSupportAttachmentBlob(activeDetailTicket.id).then((blob) => {
                      if (!blob) { toast.error(t('ATTACHMENT_DOWNLOAD_FAILED'), { id: 'admin-settings-support-download-error' }); return; }
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = activeDetailTicket.attachmentName || 'attachment';
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                    });
                  }}
                  className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-info-border bg-info-bg px-3 py-1.5 text-xs font-semibold text-info-text hover:bg-surface-hover cursor-pointer"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{t('ATTACHMENT_DOWNLOAD')}</span>
                </button>
              </div>
            )}
            {activeDetailTicket.resolutionNotes && (
              <div className="sm:col-span-2 pt-2 border-t border-border">
                <dt className="font-semibold uppercase tracking-wider text-success-text">{t('FIELD_RESOLUTION_NOTES')}</dt>
                <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-text-primary bg-success-bg p-3 rounded-lg border border-success-border">
                  {activeDetailTicket.resolutionNotes}
                </dd>
              </div>
            )}
            <div className="sm:col-span-2 pt-2 border-t border-border space-y-2">
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">
                {t('REPLIES_THREAD_TITLE')} ({activeDetailTicket.messages.length})
              </dt>
              {activeDetailTicket.messages.length === 0 ? (
                <dd className="rounded-lg border border-border bg-card p-3 text-text-secondary">{t('NO_REPLIES_YET')}</dd>
              ) : (
                <dd className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {activeDetailTicket.messages.map((msg) => (
                    <div
                      key={msg.id || `${msg.role}-${msg.timestamp}`}
                      className={`rounded-lg border p-2.5 space-y-1 ${
                        msg.role === 'support_agent'
                          ? 'border-info-border bg-info-bg'
                          : 'border-border bg-card'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-text-primary">
                          {msg.sender} ({msg.role === 'support_agent' ? t('ROLE_SUPPORT_TEAM') : msg.role === 'system' ? t('ROLE_SYSTEM') : t('ROLE_LIBRARY_ADMIN')})
                        </span>
                        <span className="font-mono text-text-secondary">{msg.timestamp.slice(0, 16).replace('T', ' ')}</span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed text-text-primary">{msg.text}</p>
                    </div>
                  ))}
                </dd>
              )}
            </div>
          </dl>
        )}

        <DialogFooter className="flex justify-end pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            {t('CLOSE')}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
