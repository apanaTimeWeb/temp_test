'use client';
// DATA FLOW: attendance_qr_scanner page -> TanStack Query v5 useMutation + useRef Idempotency-Key -> qr_scanner.api -> backend.

import { scanManagerAttendanceQr } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import { MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.query_keys';
import type { ManagerAttendanceQrScannerTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import {
  evaluateEarlyShiftEntry,
  playKioskBeep,
  type EarlyEntryWarningData,
  type QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export function useManagerAttendanceQrScanner(
  initialSmartId: string,
  scope: ManagerAttendanceQrScannerTenantScope = {},
) {
  const tErrors = useTranslations('manager.manager_qr_scanner.errors');
  const queryClient = useQueryClient();
  const scanKeyRef = useRef<string | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const [manualInput, setManualInput] = useState(initialSmartId);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [earlyEntryWarning, setEarlyEntryWarning] = useState<EarlyEntryWarningData | null>(null);
  const [recentLog, setRecentLog] = useState<QrRecentScanLog | null>(null);

  const scanMutation = useMutation({
    mutationFn: async (input: { smartId: string; action: 'CHECK_IN' | 'CHECK_OUT'; overrideEarly: boolean }) => {
      const key = scanKeyRef.current ?? createIdempotencyKey();
      scanKeyRef.current = key;
      const res = await scanManagerAttendanceQr({ smartId: input.smartId, action: input.action }, key);
      if (!res.success || !res.data) {
        throw new Error(res.message || tErrors('SCAN_FAILED'));
      }
      return { data: res.data, input };
    },
    onSuccess: async ({ data, input }) => {
      scanKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.all(tenantScope) });
      if (isSoundEnabled) playKioskBeep('success');
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const candidateId = input.smartId.toUpperCase();
      const studentName = String(data.studentName ?? data.memberName ?? input.smartId);
      const resolvedSmartId = String(data.smartId ?? data.memberCode ?? candidateId);
      setRecentLog({
        studentName,
        smartId: resolvedSmartId,
        seat: String(data.seatCode ?? data.seat ?? '—'),
        shift: String(data.shiftName ?? data.shift ?? '—'),
        action: input.action,
        time,
        warningNote: input.overrideEarly ? 'Manager Override: Approved Early Entry' : undefined,
      });
      setEarlyEntryWarning(null);
      setManualInput('');
      toast.success(`${input.action === 'CHECK_IN' ? 'Check-In' : 'Check-Out'} recorded for ${studentName} (${resolvedSmartId}) at ${time}!`, {
        id: `qr-scanner-${input.action.toLowerCase()}-${resolvedSmartId}`,
      });
    },
    onError: (err) => {
      if (isSoundEnabled) playKioskBeep('warning');
      toast.error(err instanceof Error && err.message ? err.message : tErrors('SCAN_FAILED'), {
        id: 'qr-scanner-live-error',
      });
    },
  });

  const handleManualAction = useCallback(
    (action: 'CHECK_IN' | 'CHECK_OUT', overrideEarly = false) => {
      const trimmed = manualInput.trim();
      if (!trimmed) {
        toast.error('Please enter a student Smart ID, Barcode, or Name.', { id: 'qr-scanner-empty-input' });
        return;
      }

      const candidateId = trimmed.toUpperCase();
      if (action === 'CHECK_IN' && !overrideEarly) {
        const warning = evaluateEarlyShiftEntry(candidateId, trimmed);
        if (warning) {
          if (isSoundEnabled) playKioskBeep('warning');
          setEarlyEntryWarning(warning);
          toast.error(
            `Early Shift Entry Restricted: ${trimmed} is assigned to ${warning.shiftName} shift (${warning.shiftWindow}). Scan at ${warning.currentTimeStr} blocked.`,
            { id: `qr-scanner-early-entry-${candidateId}` },
          );
          return;
        }
      }

      scanKeyRef.current = createIdempotencyKey();
      void scanMutation.mutateAsync({ smartId: trimmed, action, overrideEarly }).catch(() => undefined);
    },
    [isSoundEnabled, manualInput, scanMutation],
  );

  return {
    manualInput,
    setManualInput,
    isSoundEnabled,
    setIsSoundEnabled,
    earlyEntryWarning,
    setEarlyEntryWarning,
    recentLog,
    handleManualAction,
    isScanning: scanMutation.isPending,
  };
}
