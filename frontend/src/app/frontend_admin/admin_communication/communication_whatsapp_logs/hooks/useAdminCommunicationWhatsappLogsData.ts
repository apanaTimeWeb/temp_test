// RESPONSIBILITY: Manage live WhatsApp logs loading, retry mutation, and error surfacing.
// DATA FLOW: AdminCommunicationWhatsappLogsPage -> useAdminCommunicationWhatsappLogsData -> API -> backend controller.
import { useCallback, useEffect, useState } from 'react';
import { toast as sonnerToast } from 'sonner';
import {
  fetchAdminWhatsappLogs,
  retryAdminWhatsappLog,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.api';
import { ADMIN_COMMUNICATION_WHATSAPP_LOGS_DEMO_DATA } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/config/admin_communication_whatsapp_logs.demo_data';
import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export function useAdminCommunicationWhatsappLogsData(
  showToast: (msg: string) => void,
  onRetrySuccess: (id: string) => void,
) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const { selectedBranch, isAllBranches } = useAdminBranch();
  const [logs, setLogs] = useState<AdminCommunicationWhatsappLog[]>(() =>
    isDemoMode ? ADMIN_COMMUNICATION_WHATSAPP_LOGS_DEMO_DATA : [],
  );

  // Effect contract: fetch live WhatsApp logs when not in demo mode; cleanup prevents stale updates.
  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchAdminWhatsappLogs(selectedBranch?.id)
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          sonnerToast.error(res.message || 'Failed to load WhatsApp logs', {
            id: 'admin-whatsapp-logs-load-error',
          });
          return;
        }
        const rows = Array.isArray(res.data)
          ? res.data
          : res.data && typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
            ? ((res.data as { items: unknown[] }).items)
            : [];
        const mapped: AdminCommunicationWhatsappLog[] = rows.map((raw) => {
          const r = raw as Record<string, unknown>;
          const st = String(r.status ?? 'SENT').trim().toUpperCase();
          const status: AdminCommunicationWhatsappLog['status'] =
            st === 'DELIVERED' || st === 'READ' ? 'Delivered' : st === 'FAILED' ? 'Failed' : 'Sent';
          const modeRaw = String(r.dispatchMode ?? '').trim().toLowerCase();
          const sentAt = String(r.sentAt ?? r.createdAt ?? '').slice(0, 16).replace('T', ' ');
          const msgText = String(r.messagePreview ?? r.message ?? '');
          return {
            id: String(r.id ?? ''),
            student: String(r.studentName ?? r.recipientName ?? 'Member'),
            phone: String(r.phone ?? ''),
            type: (String(r.messageType ?? r.type ?? 'Notice')) as AdminCommunicationWhatsappLog['type'],
            messagePreview: msgText,
            message: msgText,
            dateTime: sentAt,
            status,
            sentAt,
            error: typeof r.errorMessage === 'string' ? r.errorMessage : '',
            dispatchMode: modeRaw.includes('auto') ? 'auto_api_single' : 'manual_free_web',
            branch: typeof r.branchName === 'string' ? r.branchName : selectedBranch?.name,
          };
        });
        setLogs(mapped);
      })
      .catch((err) => {
        if (active) {
          setLogs([]);
          sonnerToast.error(err instanceof Error ? err.message : 'Failed to load WhatsApp logs', {
            id: 'admin-whatsapp-logs-load-error',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [isDemoMode, selectedBranch]);

  const handleRetry = useCallback(
    (id: string) => {
      if (!isDemoMode) {
        void retryAdminWhatsappLog(id, createIdempotencyKey())
          .then((res) => {
            if (!res.success) {
              showToast(res.message || 'Failed to retry WhatsApp delivery.');
              return;
            }
            setLogs((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'Sent', error: '' } : l)));
            onRetrySuccess(id);
            showToast(`WhatsApp message #${id} re-queued for delivery.`);
          })
          .catch((err) => {
            showToast(err instanceof Error ? err.message : 'Failed to retry WhatsApp delivery.');
          });
        return;
      }
      setLogs((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'Sent', error: '' } : l)));
      onRetrySuccess(id);
      showToast(`WhatsApp message #${id} re-queued for delivery.`);
    },
    [isDemoMode, onRetrySuccess, showToast],
  );

  return { isDemoMode, logs, selectedBranch, isAllBranches, handleRetry };
}
