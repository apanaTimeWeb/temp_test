'use client';
// RESPONSIBILITY: Detail inspection modal with event timeline, failure diagnostics, and retry trigger in Cyber-Luxury styling.
// FLOW: SuperadminCommunicationNotificationCenterMain -> DetailModal -> retry / close.

import { useEffect, useState } from 'react';
import {
  X,
  AlertTriangle,
  Globe,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { useSuperadminCommunicationNotificationCenterStore } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/state/useSuperadminCommunicationNotificationCenterStore';
import { useRetryNotificationMutation } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/hooks/useSuperadminCommunicationNotificationCenterQueries';
import {
  NOTIFICATION_PRIORITY_CONFIG,
  NOTIFICATION_STATUS_CONFIG,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/constants/SuperadminCommunicationNotificationCenterNotificationConstants';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { createIdempotencyKey } from '@/lib/api';
import { ModalPortal } from '@/components/ui/ModalPortal';

export function SuperadminCommunicationNotificationCenterDetailModal() {
  const { selectedNotification, setSelectedNotification } = useSuperadminCommunicationNotificationCenterStore();
  const retryMutation = useRetryNotificationMutation();
  const [isRetrying, setIsRetrying] = useState(false);

  useModalScrollLock(Boolean(selectedNotification));

  useEffect(() => {
    if (!selectedNotification) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelectedNotification(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNotification, setSelectedNotification]);

  if (!selectedNotification) return null;

  const statusCfg = NOTIFICATION_STATUS_CONFIG[selectedNotification.status] ?? NOTIFICATION_STATUS_CONFIG.PENDING;
  const priorityCfg = NOTIFICATION_PRIORITY_CONFIG[selectedNotification.priority] ?? NOTIFICATION_PRIORITY_CONFIG.NORMAL;
  const isFailed = selectedNotification.status === 'FAILED' || selectedNotification.status === 'BOUNCED';

  const handleRetry = async () => {
    setIsRetrying(true);
    const idempotencyKey = createIdempotencyKey();
    try {
      const res = await retryMutation.mutateAsync({ id: selectedNotification.id, idempotencyKey });
      setSelectedNotification(res);
    } catch {
      // Error surfaced via mutation onError toast
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <ModalPortal><div
      className="fixed inset-0 z-30 bg-overlay-backdrop backdrop-blur-md flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setSelectedNotification(null);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        className="bg-overlay border border-border shadow-dialog rounded-3xl w-full max-w-xl p-5 sm:p-7 relative space-y-4 text-text-primary max-h-[90vh] overflow-y-auto motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200 ease-out"
        data-testid="notif-detail-dialog"
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-border">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}>
                {statusCfg.label}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${priorityCfg.badgeClass}`}>
                {priorityCfg.icon} {priorityCfg.label}
              </span>
            </div>
            <h2 id="detail-modal-title" className="text-base sm:text-lg font-bold text-text-primary mt-1.5">
              {selectedNotification.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setSelectedNotification(null)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Diagnostics Box if Failed */}
        {isFailed && (
          <div className="p-4 rounded-2xl bg-danger-bg border border-border space-y-3">
            <div className="flex items-start gap-2.5 text-danger-text text-xs">
              <AlertTriangle className="w-4 h-4 text-danger-text shrink-0 mt-0.5" />
              <div>
                <strong className="text-danger-text">Transmission Failure Reason:</strong>
                <p className="mt-1 font-mono text-xs text-danger-text leading-relaxed">
                  {selectedNotification.failureReason ?? 'Gateway rejected message'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border text-xs text-danger-text">
              <span>Retries Attempted: {selectedNotification.retryCount} of {selectedNotification.maxRetries}</span>
              <button
                type="button"
                disabled={isRetrying}
                onClick={() => { void handleRetry(); }}
                className="min-h-11 px-3.5 py-2 rounded-xl bg-danger hover:opacity-90 text-on-danger font-semibold text-xs motion-safe:transition-all flex items-center gap-1.5 cursor-pointer shadow-sm motion-safe:active:scale-95"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'motion-safe:animate-spin' : ''}`} />
                <span>{isRetrying ? 'Retrying…' : 'Retry Transmission'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Target and Recipient Specs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-4 rounded-2xl bg-surface border border-border">
          <div>
            <span className="text-xs text-text-secondary uppercase font-bold block">Target Scope</span>
            {selectedNotification.targetScope === 'GLOBAL' ? (
              <span className="text-info-text font-semibold flex items-center gap-1.5 mt-1">
                <Globe className="w-3.5 h-3.5 text-info-text" /> Global Broadcast
              </span>
            ) : (
              <span className="text-purple-text font-semibold flex items-center gap-1.5 mt-1">
                <Building2 className="w-3.5 h-3.5 text-purple-text" /> {selectedNotification.targetAccount?.name ?? 'Specific Account'}
              </span>
            )}
          </div>

          <div>
            <span className="text-xs text-text-secondary uppercase font-bold block">Recipient</span>
            <span className="text-text-primary font-bold block mt-1">
              {selectedNotification.targetRecipient.name}
            </span>
            {selectedNotification.targetRecipient.email && (
              <span className="text-xs text-text-secondary block">
                {selectedNotification.targetRecipient.email.replace(/(^.).*(@.*$)/, '$1***$2')}
              </span>
            )}
          </div>

          <div>
            <span className="text-xs text-text-secondary uppercase font-bold block">Active Channels</span>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              {selectedNotification.channels.map((ch) => (
                <span key={ch} className="px-2 py-0.5 rounded-md text-xs bg-card border border-border text-text-primary font-semibold">
                  {ch}
                </span>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs text-text-secondary uppercase font-bold block">Dispatched Timestamp</span>
            <span className="text-text-secondary block mt-1">
              {new Date(selectedNotification.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Message Payload */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-text-secondary">Message Content</span>
          <div className="p-4 rounded-2xl bg-surface border border-border text-xs font-mono leading-relaxed whitespace-pre-wrap text-text-primary">
            {selectedNotification.message}
          </div>
        </div>

        {/* Technical Metadata */}
        <div className="p-3.5 rounded-2xl bg-surface border border-border text-xs font-mono text-text-secondary space-y-1">
          <div><span className="font-semibold">ID:</span> {selectedNotification.id}</div>
          <div><span className="font-semibold">Idempotency Key:</span> {selectedNotification.idempotencyKey}</div>
          {selectedNotification.deliveredAt && (
            <div><span className="font-semibold">Delivered At:</span> {selectedNotification.deliveredAt}</div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => setSelectedNotification(null)}
            className="min-h-11 px-5 py-2.5 rounded-xl bg-surface hover:bg-surface-hover text-text-primary border border-border font-semibold text-xs sm:text-sm cursor-pointer motion-safe:transition-all motion-safe:active:scale-95"
          >
            Close Details
          </button>
        </div>
      </div>
    </div></ModalPortal>
  );
}
