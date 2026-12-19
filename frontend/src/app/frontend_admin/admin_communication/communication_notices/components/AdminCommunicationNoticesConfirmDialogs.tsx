'use client';

import type { Notice } from '@/app/frontend_admin/admin_communication/communication_notices/types/AdminCommunicationNoticesComponentTypes';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminCommunicationNoticesConfirmDialogsProps {
  deleteItem: Notice | null;
  broadcastItem: Notice | null;
  isMutating?: boolean;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  onCloseBroadcast: () => void;
  onConfirmBroadcast: () => void;
}

export function AdminCommunicationNoticesConfirmDialogs({
  deleteItem,
  broadcastItem,
  isMutating = false,
  onCloseDelete,
  onConfirmDelete,
  onCloseBroadcast,
  onConfirmBroadcast,
}: AdminCommunicationNoticesConfirmDialogsProps) {
  const t = useTranslations('ADMIN_COMMUNICATION');

  return (
    <>
      {deleteItem && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isMutating) onCloseDelete(); }}>
          <DialogContent className="relative w-full overflow-y-auto rounded-xl border border-border bg-overlay p-6 shadow-dialog max-w-[400px]">
            <DialogTitle className="text-lg mb-2 font-bold text-text-primary">{t('NOTICE_DELETE_DIALOG_TITLE')}</DialogTitle>
            <DialogDescription className="mb-5 text-sm text-text-secondary">
              Delete notice &ldquo;{deleteItem.title}&rdquo;? This action removes it from member notice boards.
            </DialogDescription>
            <div className="flex-wrap border-border pt-3 mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isMutating}
                data-testid="admin_communication-page-control-008"
                onClick={onCloseDelete}
                className="min-h-11 px-4 py-2 border border-border text-primary-text rounded hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
              >
                {t('NOTICE_CANCEL')}
              </button>
              <button
                type="button"
                disabled={isMutating}
                data-testid="admin_communication-page-control-009"
                onClick={onConfirmDelete}
                className="inline-flex min-h-11 items-center gap-2 px-4 py-2 bg-danger-bg text-danger-text border border-danger rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors disabled:opacity-50"
              >
                {isMutating && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>Delete Notice</span>
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {broadcastItem && (
        <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && !isMutating) onCloseBroadcast(); }}>
          <DialogContent className="relative w-full overflow-y-auto rounded-xl border border-border bg-overlay p-6 shadow-dialog max-w-[420px]">
            <DialogTitle className="text-lg mb-2 font-bold text-text-primary">{t('NOTICE_BROADCAST_DIALOG_TITLE')}</DialogTitle>
            <DialogDescription className="mb-5 text-sm text-text-secondary">
              Dispatch notice &ldquo;{broadcastItem.title}&rdquo; immediately to active library members?
            </DialogDescription>
            <div className="flex-wrap border-border pt-3 mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isMutating}
                data-testid="admin_communication-page-control-010"
                onClick={onCloseBroadcast}
                className="min-h-11 px-4 py-2 border border-border text-primary-text rounded hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
              >
                {t('NOTICE_CANCEL')}
              </button>
              <button
                type="button"
                disabled={isMutating}
                data-testid="admin_communication-page-control-011"
                onClick={onConfirmBroadcast}
                className="inline-flex min-h-11 items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors disabled:opacity-50"
              >
                {isMutating && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden="true" />}
                <span>Broadcast Now</span>
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export default AdminCommunicationNoticesConfirmDialogs;
