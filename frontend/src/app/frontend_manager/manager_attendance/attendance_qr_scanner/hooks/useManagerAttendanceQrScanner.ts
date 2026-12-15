'use client';
// DATA FLOW: attendance_qr_scanner page -> TanStack Query v5 useMutation + useRef Idempotency-Key -> qr_scanner.api -> backend.

import {
  fetchManagerQrRecentScans,
  scanManagerAttendanceQr,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import { MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.query_keys';
import type { ManagerAttendanceQrScannerTenantScope } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import {
  mapQrScanToRecentLog,
  parseEarlyShiftError,
  playKioskBeep,
  type EarlyEntryWarningData,
  type QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  const lastScanPayloadRef = useRef<string | null>(null);
  const tenantScope = useMemo(
    () => ({ tenantId: scope.tenantId ?? null, branchId: scope.branchId ?? null, userId: scope.userId ?? null }),
    [scope.tenantId, scope.branchId, scope.userId],
  );

  const [manualInput, setManualInput] = useState(initialSmartId);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [earlyEntryWarning, setEarlyEntryWarning] = useState<EarlyEntryWarningData | null>(null);
  const [lastScanLog, setLastScanLog] = useState<QrRecentScanLog | null>(null);

  const recentScansQuery = useQuery({
    queryKey: MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(tenantScope),
    queryFn: () => fetchManagerQrRecentScans(scope.branchId ?? undefined),
  });

  const scanMutation = useMutation({
    mutationFn: async (input: { smartId: string; action: 'CHECK_IN' | 'CHECK_OUT'; overrideEarly: boolean }) => {
      const payloadSignature = `${input.smartId}|${input.action}|${input.overrideEarly ? '1' : '0'}`;
      if (lastScanPayloadRef.current !== payloadSignature) {
        scanKeyRef.current = null;
        lastScanPayloadRef.current = payloadSignature;
      }
      const key = scanKeyRef.current ?? createIdempotencyKey();
      scanKeyRef.current = key;
      const res = await scanManagerAttendanceQr(
        { smartId: input.smartId, action: input.action, overrideEarly: input.overrideEarly },
        key,
      );
      if (!res.success || !res.data) {
        throw new Error(res.message || tErrors('SCAN_FAILED'));
      }
      return { data: res.data, input };
    },
    onSuccess: async ({ data, input }) => {
      scanKeyRef.current = null;
      lastScanPayloadRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.all(tenantScope) });
      if (isSoundEnabled) playKioskBeep('success');
      const mapped = mapQrScanToRecentLog(data, input.smartId);
      const logEntry: QrRecentScanLog = {
        ...mapped,
        action: input.action,
        warningNote:
          mapped.warningNote ?? (input.overrideEarly ? 'Manager Override: Approved Early Entry' : undefined),
      };
      setLastScanLog(logEntry);
      setEarlyEntryWarning(null);
      setManualInput('');
      toast.success(
        `${input.action === 'CHECK_IN' ? 'Check-In' : 'Check-Out'} recorded for ${logEntry.studentName} (${logEntry.smartId}) at ${logEntry.time}!`,
        {
          id: `qr-scanner-${input.action.toLowerCase()}-${logEntry.smartId}`,
        },
      );
    },
    onError: (err) => {
      if (isSoundEnabled) playKioskBeep('warning');
      const message = err instanceof Error && err.message ? err.message : tErrors('SCAN_FAILED');
      const earlyWarning = parseEarlyShiftError(message);
      if (earlyWarning) {
        setEarlyEntryWarning(earlyWarning);
        toast.error(
          `Early Shift Entry Restricted: ${earlyWarning.studentName} is assigned to ${earlyWarning.shiftName} shift (${earlyWarning.shiftWindow}). Scan at ${earlyWarning.currentTimeStr} blocked.`,
          { id: `qr-scanner-early-entry-${earlyWarning.smartId}` },
        );
        return;
      }
      toast.error(message, {
        id: 'qr-scanner-live-error',
      });
    },
  });

  const handleManualAction = useCallback(
    (action: 'CHECK_IN' | 'CHECK_OUT', overrideEarly = false) => {
      const trimmed = (overrideEarly && earlyEntryWarning?.smartId
        ? manualInput.trim() || earlyEntryWarning.smartId
        : manualInput.trim());
      if (!trimmed) {
        toast.error('Please enter a student Smart ID, Barcode, or Name.', { id: 'qr-scanner-empty-input' });
        return;
      }

      void scanMutation.mutateAsync({ smartId: trimmed, action, overrideEarly }).catch(() => undefined);
    },
    [earlyEntryWarning?.smartId, manualInput, scanMutation],
  );

  const recentScans = recentScansQuery.data ?? [];
  const recentLog = lastScanLog ?? recentScans[0] ?? null;

  return {
    manualInput,
    setManualInput,
    isSoundEnabled,
    setIsSoundEnabled,
    earlyEntryWarning,
    setEarlyEntryWarning,
    recentLog,
    recentScans,
    isLoading: recentScansQuery.isLoading,
    isError: recentScansQuery.isError,
    error: recentScansQuery.error,
    refetchRecentScans: recentScansQuery.refetch,
    handleManualAction,
    isScanning: scanMutation.isPending,
  };
}
