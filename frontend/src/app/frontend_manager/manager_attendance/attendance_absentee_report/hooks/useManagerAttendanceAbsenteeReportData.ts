'use client';
// DATA FLOW: attendance_absentee_report page -> TanStack Query v5 -> absentee_report.api -> backend; reconciles parent alerts authoritatively.

import {
  fetchManagerAbsenteeReport,
  notifyManagerAbsenteeParent,
  sendManagerAbsenteeAlerts,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.query_keys';
import type {
  ManagerAttendanceAbsenteeReportSampleAbsentee,
  ManagerAttendanceAbsenteeReportTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef } from 'react';
import { toast } from 'sonner';

function mapAbsenteeRows(data: unknown): ManagerAttendanceAbsenteeReportSampleAbsentee[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => {
    const r = raw as Record<string, unknown>;
    const name = String(r.name ?? 'Student');
    return {
      id: String(r.memberId ?? r.id ?? ''),
      name,
      initials: name.trim().slice(0, 2).toUpperCase() || 'ST',
      smartId: String(r.smartId ?? r.memberCode ?? r.memberId ?? '—'),
      shift: String(r.shiftName ?? r.shift ?? 'Morning'),
      daysAbsent: Number(r.consecutiveAbsentDays ?? r.daysAbsent ?? 0),
      lastSeen: String(r.lastAttendanceDate ?? r.lastSeen ?? '—').slice(0, 10),
      parentPhone: String(r.parentPhone ?? r.emergencyContact ?? r.phone ?? '—'),
      parentEmail: String(r.parentEmail ?? ''),
      notified: Boolean(r.alerted ?? r.notified ?? false),
    };
  });
}

export function useManagerAttendanceAbsenteeReportData(scope: ManagerAttendanceAbsenteeReportTenantScope = {}) {
  const tErrors = useTranslations('manager.manager_absentee_report.errors');
  const queryClient = useQueryClient();
  const notifyKeyRef = useRef<string | null>(null);
  const bulkAlertKeyRef = useRef<string | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );
  const listKey = MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS.list(tenantScope);

  const reportQuery = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerAbsenteeReport();
      if (!res.success) {
        const msg = res.message || tErrors('LOAD_FAILED');
        toast.error(msg, { id: 'absentee-report-load-error' });
        throw new Error(msg);
      }
      return mapAbsenteeRows(res.data);
    },
  });

  const notifyMutation = useMutation({
    mutationFn: async (item: ManagerAttendanceAbsenteeReportSampleAbsentee) => {
      const key = notifyKeyRef.current ?? createIdempotencyKey();
      notifyKeyRef.current = key;
      const res = await notifyManagerAbsenteeParent(String(item.id), key);
      if (!res.success) throw new Error(res.message || tErrors('NOTIFY_FAILED'));
      return item;
    },
    onSuccess: async (item) => {
      notifyKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: listKey });
      toast.success(`WhatsApp notice dispatched for ${item.name}`, { id: `absentee-whatsapp-${item.smartId}` });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('NOTIFY_FAILED'), {
        id: 'absentee-notify-parent-error',
      });
    },
  });

  const bulkAlertMutation = useMutation({
    mutationFn: async () => {
      const key = bulkAlertKeyRef.current ?? createIdempotencyKey();
      bulkAlertKeyRef.current = key;
      const res = await sendManagerAbsenteeAlerts(key);
      if (!res.success) throw new Error(res.message || tErrors('BULK_ALERT_FAILED'));
      return res.data;
    },
    onSuccess: async () => {
      bulkAlertKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: listKey });
      toast.success('Bulk WhatsApp alerts queued successfully!', { id: 'absentee-bulk-whatsapp-queued' });
    },
    onError: (err) => {
      toast.error(err instanceof Error && err.message ? err.message : tErrors('BULK_ALERT_FAILED'), {
        id: 'absentee-bulk-alerts-error',
      });
    },
  });

  const notifyParent = useCallback(async (item: ManagerAttendanceAbsenteeReportSampleAbsentee): Promise<boolean> => {
    notifyKeyRef.current = createIdempotencyKey();
    return notifyMutation.mutateAsync(item).then(() => true).catch(() => false);
  }, [notifyMutation]);

  const dispatchBulkAlerts = useCallback(async (_filteredIds: Set<string>): Promise<void> => {
    bulkAlertKeyRef.current = createIdempotencyKey();
    await bulkAlertMutation.mutateAsync().catch(() => undefined);
  }, [bulkAlertMutation]);

  const markExcused = useCallback((studentSmartId: string, reason: string, duration?: string) => {
    queryClient.setQueryData<ManagerAttendanceAbsenteeReportSampleAbsentee[]>(listKey, (prev = []) =>
      prev.map((r) => (r.smartId === studentSmartId ? { ...r, excused: true, leaveReason: reason, leaveDuration: duration || '10 Days' } : r)),
    );
    toast.success(`Absence for ${studentSmartId} marked as Excused / On Leave (${reason})`, { id: `absentee-excused-${studentSmartId}` });
  }, [listKey, queryClient]);

  const revokeExcused = useCallback((studentSmartId: string) => {
    queryClient.setQueryData<ManagerAttendanceAbsenteeReportSampleAbsentee[]>(listKey, (prev = []) =>
      prev.map((r) => (r.smartId === studentSmartId ? { ...r, excused: false, leaveReason: undefined } : r)),
    );
    toast.info(`Excused status revoked for ${studentSmartId}`, { id: `absentee-revoke-${studentSmartId}` });
  }, [listKey, queryClient]);

  return {
    rowsList: reportQuery.data ?? [],
    notifyParent,
    dispatchBulkAlerts,
    markExcused,
    revokeExcused,
    isLoading: reportQuery.isPending,
  };
}
