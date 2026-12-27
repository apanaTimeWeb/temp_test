'use client';
// RESPONSIBILITY: Mutations for notify parent, bulk alerts, and excused leave using pure UUIDv4 Idempotency-Keys.

import {
  notifyManagerAbsenteeParent,
  sendManagerAbsenteeAlerts,
  setManagerAbsenteeExcusedLeave,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.api';
import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/api/manager_attendance_absentee_report.query_keys';
import { useManagerAttendanceAbsenteeExport } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeExport';
import type {
  ManagerAttendanceAbsenteeReportQueryParams,
  ManagerAttendanceAbsenteeReportSampleAbsentee,
  ManagerAttendanceAbsenteeReportTenantScope,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import {
  resolveAbsenteeErrorMessage,
  type AbsenteeReportErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportErrorHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useRef } from 'react';
import { toast } from '@/lib/toast';

type TaggedKey = { tag: string; key: string };

export function useManagerAttendanceAbsenteeMutations(
  rows: ManagerAttendanceAbsenteeReportSampleAbsentee[],
  scope: ManagerAttendanceAbsenteeReportTenantScope,
) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const tErrors = useTranslations('manager.manager_absentee_report.errors');
  const queryClient = useQueryClient();
  const listKey = MANAGER_ATTENDANCE_ABSENTEE_REPORT_QUERY_KEYS.list(scope);
  const { exportServerCsv, isExportingCsv } = useManagerAttendanceAbsenteeExport(scope);

  const notifyKeyRef = useRef<TaggedKey | null>(null);
  const bulkKeyRef = useRef<TaggedKey | null>(null);
  const excusedKeyRef = useRef<TaggedKey | null>(null);
  const errMsg = useCallback(
    (err: unknown) => resolveAbsenteeErrorMessage(err, (k: AbsenteeReportErrorKey) => tErrors(k)),
    [tErrors],
  );

  const notifyMutation = useMutation({
    mutationFn: async (vars: { item: ManagerAttendanceAbsenteeReportSampleAbsentee; message?: string }) => {
      const targetId = String(vars.item.id);
      const tag = JSON.stringify({ targetId, message: vars.message ?? '' });
      if (!notifyKeyRef.current || notifyKeyRef.current.tag !== tag) {
        notifyKeyRef.current = { tag, key: createIdempotencyKey() };
      }
      const res = await notifyManagerAbsenteeParent(targetId, notifyKeyRef.current.key, vars.message);
      if (!res.success) throw res;
      return vars.item;
    },
    onSuccess: async (item) => {
      notifyKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: listKey });
      toast.success(tUi('toast_whatsapp_dispatched', { name: item.name }), { id: `absentee-whatsapp-${item.smartId}` });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'absentee-notify-parent-error' }),
  });

  const bulkMutation = useMutation({
    mutationFn: async (filters?: ManagerAttendanceAbsenteeReportQueryParams) => {
      const merged = { ...(scope.branchId ? { branchId: scope.branchId } : {}), ...(filters ?? {}) };
      const tag = JSON.stringify(merged);
      if (!bulkKeyRef.current || bulkKeyRef.current.tag !== tag) {
        bulkKeyRef.current = { tag, key: createIdempotencyKey() };
      }
      const res = await sendManagerAbsenteeAlerts(bulkKeyRef.current.key, merged);
      if (!res.success) throw res;
      return res.data;
    },
    onSuccess: async () => {
      bulkKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: listKey });
      toast.success(tUi('toast_bulk_queued'), { id: 'absentee-bulk-whatsapp-queued' });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'absentee-bulk-alerts-error' }),
  });

  const excusedMutation = useMutation({
    mutationFn: async (vars: { memberId: string; studentSmartId: string; excused: boolean; reason?: string; duration?: string }) => {
      const tag = JSON.stringify({
        memberId: vars.memberId,
        excused: vars.excused,
        reason: vars.reason ?? null,
        duration: vars.duration ?? null,
      });
      if (!excusedKeyRef.current || excusedKeyRef.current.tag !== tag) {
        excusedKeyRef.current = { tag, key: createIdempotencyKey() };
      }
      const res = await setManagerAbsenteeExcusedLeave(
        vars.memberId,
        { excused: vars.excused, leaveReason: vars.reason, leaveDuration: vars.duration },
        excusedKeyRef.current.key,
      );
      if (!res.success) throw res;
      return vars;
    },
    onSuccess: async (vars) => {
      excusedKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: listKey });
      const toastId = vars.excused ? `absentee-excused-${vars.studentSmartId}` : `absentee-revoke-${vars.studentSmartId}`;
      if (vars.excused) toast.success(tUi('toast_excused_marked', { id: vars.studentSmartId, reason: vars.reason ?? '' }), { id: toastId });
      else toast.info(tUi('toast_excused_revoked', { id: vars.studentSmartId }), { id: toastId });
    },
    onError: (err) => toast.error(errMsg(err), { id: 'absentee-excused-error' }),
  });

  const notifyParent = useCallback(async (item: ManagerAttendanceAbsenteeReportSampleAbsentee, message?: string) => {
    try { await notifyMutation.mutateAsync({ item, message }); return true; } catch { return false; }
  }, [notifyMutation]);

  const dispatchBulkAlerts = useCallback(async (filters?: ManagerAttendanceAbsenteeReportQueryParams): Promise<boolean> => {
    try { await bulkMutation.mutateAsync(filters); return true; } catch { return false; }
  }, [bulkMutation]);

  const updateExcused = useCallback(async (smartId: string, excused: boolean, reason?: string, duration?: string) => {
    const target = rows.find((r) => r.smartId === smartId || r.id === smartId);
    if (!target?.id) {
      toast.error(tUi('toast_member_missing', { id: smartId }), { id: excused ? 'absentee-excused-missing' : 'absentee-revoke-missing' });
      return false;
    }
    try {
      await excusedMutation.mutateAsync({ memberId: String(target.id), studentSmartId: smartId, excused, reason, duration });
      return true;
    } catch { return false; }
  }, [excusedMutation, rows, tUi]);

  const markExcused = useCallback((id: string, reason: string, dur?: string) => updateExcused(id, true, reason, dur), [updateExcused]);
  const revokeExcused = useCallback((id: string) => updateExcused(id, false), [updateExcused]);

  return {
    notifyParent, dispatchBulkAlerts, markExcused, revokeExcused, exportServerCsv,
    isNotifying: notifyMutation.isPending, isSendingBulk: bulkMutation.isPending,
    isUpdatingLeave: excusedMutation.isPending, isExportingCsv,
  };
}
