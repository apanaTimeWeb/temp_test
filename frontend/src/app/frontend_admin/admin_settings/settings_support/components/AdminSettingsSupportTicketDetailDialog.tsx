'use client';

// RESPONSIBILITY: Renders the support ticket detail dialog for AdminSupportTicketsPanel.

import type {
  LiveSupportTicketItem,
  SupportTicketPriority,
} from '@/app/frontend_admin/admin_settings/settings_support/hooks/useAdminSettingsSupportData';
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
