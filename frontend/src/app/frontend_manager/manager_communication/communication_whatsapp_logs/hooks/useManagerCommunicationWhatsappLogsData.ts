'use client';
// DATA FLOW: communication_whatsapp_logs page -> this hook -> whatsapp_logs.api -> backend; surfaces fetch & refresh errors cleanly.

import { fetchManagerWhatsappLogs } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/api/manager_communication_whatsapp_logs.api';
import {
  MANAGER_COMMUNICATION_SAMPLE_WHATSAPP_LOGS,
  type WaLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/hooks/ManagerCommunicationWhatsappLogsDemoRepository';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

function extractLogs(data: unknown): WaLog[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows as WaLog[];
}

export function useManagerCommunicationWhatsappLogsData(isDemoMode: boolean) {
  const [liveLogs, setLiveLogs] = useState<WaLog[]>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerWhatsappLogs()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          toast.error(res.message || 'Failed to load WhatsApp logs.', { id: 'manager-whatsapp-logs-fetch-error' });
          return;
        }
        setLiveLogs(extractLogs(res.data));
      })
      .catch((err) => {
        if (active) {
          setLiveLogs([]);
          toast.error(err instanceof Error ? err.message : 'Failed to load WhatsApp logs.', {
            id: 'manager-whatsapp-logs-fetch-error',
          });
        }
      });
    return () => { active = false; };
  }, [isDemoMode]);

  const refreshLogs = useCallback(() => {
    if (isDemoMode) {
      toast.success('WhatsApp delivery logs feed refreshed', { id: 'manager-wa-logs-refresh' });
      return;
    }
    void fetchManagerWhatsappLogs()
      .then((res) => {
        if (!res.success) {
          toast.error(res.message || 'Failed to refresh WhatsApp delivery logs', { id: 'manager-wa-logs-refresh-err' });
          return;
        }
        setLiveLogs(extractLogs(res.data));
        toast.success('WhatsApp delivery logs feed refreshed', { id: 'manager-wa-logs-refresh' });
      })
      .catch(() => {
        toast.error('Failed to refresh WhatsApp delivery logs', { id: 'manager-wa-logs-refresh-err' });
      });
  }, [isDemoMode]);

  return { logs: isDemoMode ? MANAGER_COMMUNICATION_SAMPLE_WHATSAPP_LOGS : liveLogs, refreshLogs };
}
