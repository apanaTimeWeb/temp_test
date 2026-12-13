// RESPONSIBILITY: Manage live WhatsApp logs loading, retry mutation, and error surfacing.
// DATA FLOW: AdminCommunicationWhatsappLogsPage -> useAdminCommunicationWhatsappLogsData -> API -> backend controller.
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast as sonnerToast } from 'sonner';
import {
  fetchAdminWhatsappLogs,
  retryAdminWhatsappLog,
} from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/api/admin_communication_whatsapp_logs.api';
import type { AdminCommunicationWhatsappLog } from '@/app/frontend_admin/admin_communication/communication_whatsapp_logs/types/AdminCommunicationWhatsappLogsTypes';
import { useAdminBranch } from '@/app/frontend_admin/application_infrastructure/application_infrastructure_components/AdminBranchProvider';
import { createIdempotencyKey } from '@/lib/api';

export function useAdminCommunicationWhatsappLogsData(
  showToast: (msg: string) => void,
  onRetrySuccess: (id: string) => void,
) {
  const { selectedBranch, isAllBranches } = useAdminBranch();
  const [logs, setLogs] = useState<AdminCommunicationWhatsappLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const keysRef = useRef<Record<string, string>>({});

  const getKey = useCallback((intent: string) => (keysRef.current[intent] ??= createIdempotencyKey()), []);
  const clearKey = useCallback((intent: string) => { delete keysRef.current[intent]; }, []);

  const loadLogs = useCallback(async (isMounted?: () => boolean) => {
    setIsLoading(true);
    setIsError(false);
    setErrorMessage(null);
    try {
      const res = await fetchAdminWhatsappLogs(selectedBranch?.id);
      if (isMounted && !isMounted()) return;
      if (!res.success) {
        const msg = res.message || 'Failed to load WhatsApp logs';
        setIsError(true);
        setErrorMessage(msg);
        sonnerToast.error(msg, { id: 'admin-whatsapp-logs-load-error' });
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
    } catch (err) {
      if (isMounted && !isMounted()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load WhatsApp logs';
      setLogs([]);
      setIsError(true);
      setErrorMessage(msg);
      sonnerToast.error(msg, { id: 'admin-whatsapp-logs-load-error' });
    } finally {
      if (!isMounted || isMounted()) setIsLoading(false);
    }
  }, [selectedBranch]);

  useEffect(() => {
    let active = true;
    void loadLogs(() => active);
    return () => { active = false; };
  }, [loadLogs]);

  const handleRetry = useCallback(
    (id: string) => {
      const intent = `retry:${id}`;
      void retryAdminWhatsappLog(id, getKey(intent))
        .then((res) => {
          if (!res.success) {
            showToast(res.message || 'Failed to retry WhatsApp delivery.');
            return;
          }
          clearKey(intent);
          setLogs((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'Sent', error: '' } : l)));
          onRetrySuccess(id);
          showToast(`WhatsApp message #${id} re-queued for delivery.`);
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Failed to retry WhatsApp delivery.');
        });
    },
    [clearKey, getKey, onRetrySuccess, showToast],
  );

  return { logs, isLoading, isError, errorMessage, refetch: () => loadLogs(), selectedBranch, isAllBranches, handleRetry };
}
