'use client';

// RESPONSIBILITY: Renders the support ticket detail dialog for AdminSupportTicketsPanel.

import { fetchAdminSupportAttachmentBlob, updateAdminSupportTicketStatus, uploadAdminSupportAttachment } from '@/app/frontend_admin/admin_settings/settings_support/api/admin_settings_support.api';
import { AdminSettingsSupportTicketReplyBox } from '@/app/frontend_admin/admin_settings/settings_support/components/AdminSettingsSupportTicketReplyBox';
import { createIdempotencyKey } from '@/lib/api';
import { useRef, useState } from 'react';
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
  onStatusChanged?: () => void;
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
  onStatusChanged,
}: AdminSettingsSupportTicketDetailDialogProps) {
  const t = useTranslations('ADMIN_SUPPORT');
  const getLabel = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key as Parameters<typeof t.has>[0]) ? t(key as Parameters<typeof t>[0]) : fallback;
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const statusKeyRef = useRef<{ sig: string; key: string } | null>(null);

  const handleToggleStatus = async () => {
    if (!activeDetailTicket || isUpdatingStatus) return;
    const nextStatus: 'OPEN' | 'CLOSED' = activeDetailTicket.rawStatus === 'CLOSED' ? 'OPEN' : 'CLOSED';
    const sig = `${activeDetailTicket.id}:${nextStatus}`;
    if (statusKeyRef.current?.sig !== sig) statusKeyRef.current = { sig, key: createIdempotencyKey() };
    setIsUpdatingStatus(true);
    try {
      const res = await updateAdminSupportTicketStatus(activeDetailTicket.id, nextStatus, statusKeyRef.current.key);
      if (!res.success) { toast.error(res.message || getLabel('TICKET_STATUS_UPDATE_ERROR', 'Unable to update ticket status.'), { id: 'admin-support-status-err' }); return; }
      statusKeyRef.current = null;
      toast.success(nextStatus === 'CLOSED' ? getLabel('TICKET_CLOSED_TOAST', 'Ticket closed.') : getLabel('TICKET_REOPENED_TOAST', 'Ticket reopened.'), { id: 'admin-support-status-ok' });
      onStatusChanged?.();
      onRetry();
    } catch (err) {
      toast.error(resolveAdminSettingsSupportErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: getLabel('TICKET_STATUS_UPDATE_ERROR', 'Unable to update ticket status.') }), { id: 'admin-support-status-err' });
    } finally { setIsUpdatingStatus(false); }
  };

  const handleAttachmentUpload = async (file: File | null) => {
    if (!file || !activeDetailTicket || isUploading) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(file.type)) {
      toast.error(t('ATTACHMENT_INVALID_TYPE'), { id: 'admin-settings-support-upload-type' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('ATTACHMENT_TOO_LARGE'), { id: 'admin-settings-support-upload-size' });
      return;
    }
    setIsUploading(true);
    try {
      const res = await uploadAdminSupportAttachment(activeDetailTicket.id, file);
      if (!res.success) {
        toast.error(res.message || 'Attachment upload failed. Please try again.', { id: 'admin-settings-support-upload-err' });
        return;
      }
      toast.success(getLabel('ATTACHMENT_UPLOAD_SUCCESS', 'Attachment uploaded.'), { id: 'admin-settings-support-upload-ok' });
      onRetry();
    } catch (err) {
      toast.error(resolveAdminSettingsSupportErrorMessage(err, { network: t('ERROR_NETWORK'), timeout: t('ERROR_TIMEOUT'), generic: 'Attachment upload failed. Please try again.' }), { id: 'admin-settings-support-upload-err' });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <DialogContent className="space-y-4 rounded-2xl border border-border bg-overlay text-text-primary p-6 shadow-dialog max-w-lg">
        <DialogTitle className="text-base font-bold text-text-primary">
          {activeDetailTicket ? `${activeDetailTicket.ticketCode ? `#${activeDetailTicket.ticketCode} — ` : ''}${activeDetailTicket.subject}` : t('TICKET_DETAIL_TITLE')}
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
            <button type="button" data-testid="admin_support-detail-retry" onClick={onRetry} className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-danger bg-card px-3 py-1.5 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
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
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">{getLabel('FIELD_CREATED_BY', 'Created by')}</dt>
              <dd className="mt-1 font-medium text-text-primary">
                {activeDetailTicket.createdByName
                  ? `${activeDetailTicket.createdByName}${activeDetailTicket.createdByRole ? ` (${activeDetailTicket.createdByRole})` : ''}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('ESCALATED_REFERENCE')}</dt>
              <dd className="mt-1 font-mono text-text-primary">{activeDetailTicket.superadminTicketId ? (activeDetailTicket.ticketCode || t('ESCALATED_BADGE')) : '—'}</dd>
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
                  data-testid="admin_support-detail-download"
                  onClick={() => {
                    void fetchAdminSupportAttachmentBlob(activeDetailTicket.id)
                      .then((blob) => {
                        if (!blob) { toast.error(t('ATTACHMENT_DOWNLOAD_FAILED'), { id: 'admin-settings-support-download-error' }); return; }
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = activeDetailTicket.attachmentName || 'attachment';
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                      })
                      .catch(() => {
                        toast.error(t('ATTACHMENT_DOWNLOAD_FAILED'), { id: 'admin-settings-support-download-error' });
                      });
                  }}
                  className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-info bg-info-bg px-3 py-1.5 text-xs font-semibold text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                >
                  <Download size={14} aria-hidden="true" />
                  <span>{t('ATTACHMENT_DOWNLOAD')}</span>
                </button>
              </div>
            )}
            {activeDetailTicket.rawStatus !== 'CLOSED' && (
              <div className="sm:col-span-2 pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <dt className="font-semibold uppercase tracking-wider text-text-secondary">{t('ATTACHMENT_LABEL')}</dt>
                  <dd className="mt-0.5 text-xs text-text-secondary">{activeDetailTicket.attachmentName ? getLabel('ATTACHMENT_REPLACE_BTN', 'Replace attachment') : t('ATTACHMENT_ALLOWED_HINT')}</dd>
                </div>
                <input ref={fileInputRef} disabled={isUploading} type="file" accept="image/png,image/jpeg,image/webp,application/pdf" className="sr-only" id="admin-support-detail-attachment-input" onChange={(e) => void handleAttachmentUpload(e.target.files?.[0] ?? null)} />
                <label htmlFor="admin-support-detail-attachment-input" className={`min-h-11 inline-flex items-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                  {isUploading ? getLabel('ATTACHMENT_UPLOADING', 'Uploading...') : activeDetailTicket.attachmentName ? getLabel('ATTACHMENT_REPLACE_BTN', 'Replace File') : getLabel('ATTACHMENT_UPLOAD_BTN', 'Upload Attachment')}
                </label>
              </div>
            )}
            {activeDetailTicket.resolutionNotes && (
              <div className="sm:col-span-2 pt-2 border-t border-border">
                <dt className="font-semibold uppercase tracking-wider text-success-text">{t('FIELD_RESOLUTION_NOTES')}</dt>
                <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-text-primary bg-success-bg p-3 rounded-lg border border-success">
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
                <dd className="space-y-2 max-h-56 overflow-y-auto pe-1">
                  {activeDetailTicket.messages.map((msg) => (
                    <div
                      key={msg.id || `${msg.role}-${msg.timestamp}`}
                      className={`rounded-lg border p-2.5 space-y-1 ${
                        msg.role === 'support_agent' || msg.role === 'superadmin'
                          ? 'border-info bg-info-bg'
                          : 'border-border bg-card'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-text-primary">
                          {(() => {
                            const roleLabel =
                              msg.role === 'support_agent' || msg.role === 'superadmin'
                                ? t('ROLE_SUPPORT_TEAM')
                                : msg.role === 'system'
                                  ? t('ROLE_SYSTEM')
                                  : t('ROLE_LIBRARY_ADMIN');
                            return msg.sender.trim().toLowerCase() === roleLabel.trim().toLowerCase()
                              ? msg.sender
                              : `${msg.sender} (${roleLabel})`;
                          })()}
                        </span>
                        <span className="font-mono text-text-secondary">{(() => { const d = new Date(msg.timestamp); return Number.isNaN(d.getTime()) ? msg.timestamp.slice(0, 16).replace('T', ' ') : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; })()}</span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed text-text-primary">{msg.text}</p>
                    </div>
                  ))}
                </dd>
              )}
            </div>
          </dl>
        )}

        {activeDetailTicket && activeDetailTicket.rawStatus !== 'CLOSED' && (
          <AdminSettingsSupportTicketReplyBox ticketId={activeDetailTicket.id} onReplySent={onRetry} />
        )}

        <DialogFooter className="flex flex-wrap justify-between gap-2 pt-2 border-t border-border">
          {activeDetailTicket ? (
            <button
              type="button" disabled={isUpdatingStatus} data-testid="admin_support-detail-toggle-status"
              onClick={() => void handleToggleStatus()}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-highlight px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 cursor-pointer"
            >
              {activeDetailTicket.rawStatus === 'CLOSED' ? getLabel('TICKET_REOPEN_BTN', 'Reopen Ticket') : getLabel('TICKET_CLOSE_BTN', 'Close Ticket')}
            </button>
          ) : <span />}
          <button
            type="button"
            data-testid="admin_support-detail-close"
            onClick={onClose}
            className="inline-flex min-h-11 items-center rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('CLOSE')}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
