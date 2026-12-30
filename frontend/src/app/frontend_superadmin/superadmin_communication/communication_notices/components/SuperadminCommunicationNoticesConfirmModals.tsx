'use client';
// RESPONSIBILITY: Delete and honest Broadcast confirmation modals for Platform Notices (zero fake paid-gateway claims).
// FLOW: SuperadminCommunicationNoticesModals -> SuperadminCommunicationNoticesConfirmModals

import { AlertTriangle, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SuperadminCommunicationNotice as Notice } from '@/app/frontend_superadmin/superadmin_communication/communication_notices/types/SuperadminCommunicationNoticesTypes';
import { ModalPortal } from '@/components/ui/ModalPortal';

interface SuperadminCommunicationNoticesConfirmModalsProps {
  deleteItem: Notice | null;
  broadcastItem: Notice | null;
  isDeleting: boolean;
  isBroadcasting: boolean;
  onCancelDelete: () => void;
  onConfirmDelete: () => void | Promise<void>;
  onCancelBroadcast: () => void;
  onConfirmBroadcast: () => void | Promise<void>;
}

export function SuperadminCommunicationNoticesConfirmModals({
  deleteItem,
  broadcastItem,
  isDeleting,
  isBroadcasting,
  onCancelDelete,
  onConfirmDelete,
  onCancelBroadcast,
  onConfirmBroadcast,
}: SuperadminCommunicationNoticesConfirmModalsProps) {
  const tCopy = useTranslations('SUPERADMIN_COMMUNICATION');
  const canRingBell = Boolean(
    broadcastItem &&
      broadcastItem.status === 'Active' &&
      (broadcastItem.deliveryChannels ?? ['IN_APP']).includes('IN_APP'),
  );

  return (
    <>
      {deleteItem && (
        <ModalPortal><div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-delete-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelDelete();
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-text-primary shadow-dialog space-y-4">
            <div className="flex items-center gap-2.5 text-danger-text">
              <AlertTriangle size={20} aria-hidden="true" />
              <p id="notice-delete-title" className="text-base font-bold text-text-primary">
                {tCopy('COPY.DELETE_NOTICE')}
              </p>
            </div>
            <p className="text-xs text-text-secondary leading-relaxed">
              {tCopy('COPY.NOTICES_DELETE_CONFIRM_BODY', { title: deleteItem.title })}
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onCancelDelete}
                className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-11"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmDelete}
                disabled={isDeleting}
                className="min-h-11 px-4 py-2 rounded-xl bg-danger hover:opacity-90 text-on-danger text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                data-testid="superadmin-communication-communication-notices-delete-12"
              >
                {isDeleting ? tCopy('COPY.NOTICES_DELETING') : tCopy('COPY.DELETE')}
              </button>
            </div>
          </div>
        </div></ModalPortal>
      )}

      {broadcastItem && (
        <ModalPortal><div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-broadcast-title"
          className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCancelBroadcast();
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-text-primary shadow-dialog space-y-4">
            <div className="flex items-center gap-2.5 text-info-text">
              <Send size={20} aria-hidden="true" />
              <p id="notice-broadcast-title" className="text-base font-bold text-text-primary">
                {tCopy('COPY.BROADCAST_VIA_WHATSAPP')}
              </p>
            </div>

            {canRingBell ? (
              <div className="rounded-xl border border-border bg-info-bg p-3 text-xs text-info-text leading-relaxed">
                <strong>{tCopy('COPY.NOTICES_BROADCAST_COST_LABEL')}</strong>{' '}
                {tCopy('COPY.NOTICES_BROADCAST_IN_APP_INFO')}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-warning-bg p-3 text-xs text-warning-text leading-relaxed">
                <strong>{tCopy('COPY.NOTICES_BROADCAST_COST_LABEL')}</strong>{' '}
                {tCopy('COPY.NOTICES_BROADCAST_MANUAL_ONLY_WARN')}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const msg = `Notice: ${broadcastItem.title}\n\n${broadcastItem.message}\n\nValid Till: ${broadcastItem.validTill || 'Further notice'}`;
                const popup = window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                if (popup) popup.opener = null;
              }}
              className="w-full inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-success-bg py-2 text-xs font-semibold text-success-text hover:opacity-90 cursor-pointer"
            >
              <span>{tCopy('COPY.NOTICES_SHARE_WHATSAPP_FREE')}</span>
            </button>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onCancelBroadcast}
                className="min-h-11 px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-text-secondary hover:bg-surface-hover cursor-pointer"
                data-testid="superadmin-communication-communication-notices-cancel-13"
              >
                {tCopy('COPY.CANCEL')}
              </button>
              <button
                type="button"
                onClick={onConfirmBroadcast}
                disabled={isBroadcasting}
                className="min-h-11 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
                data-testid="superadmin-communication-communication-notices-broadcast-14"
              >
                {isBroadcasting
                  ? tCopy('COPY.NOTICES_BROADCASTING')
                  : canRingBell
                    ? tCopy('COPY.NOTICES_BROADCAST_REFRESH_BTN')
                    : tCopy('COPY.NOTICES_BROADCAST_LOG_BTN')}
              </button>
            </div>
          </div>
        </div></ModalPortal>
      )}
    </>
  );
}
