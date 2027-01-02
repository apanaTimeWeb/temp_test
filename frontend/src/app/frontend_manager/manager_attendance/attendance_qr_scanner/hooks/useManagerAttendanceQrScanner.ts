'use client';
// DATA FLOW: attendance_qr_scanner page -> TanStack Query v5 + ref Idempotency-Key + scan debounce -> qr_scanner.api -> backend.
// RESPONSIBILITY: Manage tenant-scoped recent QR scans, debounced idempotent check-in/out mutations, and exact override binding.

import { fetchManagerQrRecentScans, scanManagerAttendanceQr } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import { MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.query_keys';
import { MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS, MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import type { EarlyEntryWarningData, ManagerAttendanceQrScannerErrorKey, ManagerAttendanceQrScannerTenantScope, QrRecentScanLog } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import {
  QrScannerRequestError,
  resolveQrScannerErrorKey,
  resolveQrScannerErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerErrorHelpers';
import { mapQrScanToRecentLog, parseEarlyShiftError, playKioskBeep } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { createIdempotencyKey } from '@/lib/api';
import { getCurrentUser } from '@/lib/auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export function useManagerAttendanceQrScanner(initialSmartId: string, scope: ManagerAttendanceQrScannerTenantScope = {}) {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');
  const tErrors = useTranslations('manager.manager_qr_scanner.errors');
  const queryClient = useQueryClient();
  const scanKeyRef = useRef<string | null>(null);
  const lastScanPayloadRef = useRef<string | null>(null);
  const recentScanTimestampsRef = useRef<Map<string, number>>(new Map());
  const sessionUser = getCurrentUser('manager');

  const tenantScope = useMemo<ManagerAttendanceQrScannerTenantScope>(() => ({
    tenantId: scope.tenantId ?? sessionUser?.tenantId ?? sessionUser?.libraryId ?? null,
    branchId: scope.branchId ?? sessionUser?.branchId ?? null,
    userId: scope.userId ?? sessionUser?.id ?? null,
  }), [scope.tenantId, scope.branchId, scope.userId, sessionUser?.tenantId, sessionUser?.libraryId, sessionUser?.branchId, sessionUser?.id]);

  const [manualInput, setManualInput] = useState(initialSmartId);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [earlyEntryWarning, setEarlyEntryWarning] = useState<EarlyEntryWarningData | null>(null);
  const [lastScanLog, setLastScanLog] = useState<QrRecentScanLog | null>(null);
  const [lastScanError, setLastScanError] = useState<string | null>(null);

  const recentScansQuery = useQuery({
    queryKey: MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.recentScans(tenantScope),
    queryFn: () => fetchManagerQrRecentScans({ branchId: tenantScope.branchId ?? undefined }),
  });

  const scanMutation = useMutation({
    mutationFn: async (input: { smartId: string; action: 'CHECK_IN' | 'CHECK_OUT'; overrideEarly: boolean }) => {
      const sig = `${input.smartId}|${input.action}|${input.overrideEarly ? '1' : '0'}`;
      if (lastScanPayloadRef.current !== sig) {
        scanKeyRef.current = null;
        lastScanPayloadRef.current = sig;
      }
      const key = scanKeyRef.current ?? createIdempotencyKey();
      scanKeyRef.current = key;
      const res = await scanManagerAttendanceQr(
        { smartId: input.smartId, branchId: tenantScope.branchId ?? undefined, action: input.action, overrideEarly: input.overrideEarly },
        key,
      );
      if (!res.success || !res.data) {
        throw new QrScannerRequestError(
          res.success ? MANAGER_ATTENDANCE_QR_SCANNER_HTTP_STATUS.BAD_GATEWAY : res.statusCode,
          res.success ? 'INVALID_RESPONSE_SCHEMA' : res.errorCode || 'SCAN_FAILED',
          res.success ? '' : res.message || '',
        );
      }
      return { data: res.data, input };
    },
    onSuccess: async ({ data, input }) => {
      scanKeyRef.current = null;
      lastScanPayloadRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.all(tenantScope) });
      if (isSoundEnabled) playKioskBeep('success');
      const mapped = mapQrScanToRecentLog(data, input.smartId);
      const logEntry: QrRecentScanLog = { ...mapped, action: input.action, overrideApplied: mapped.overrideApplied || input.overrideEarly };
      setLastScanLog(logEntry);
      setEarlyEntryWarning(null);
      setLastScanError(null);
      setManualInput('');
      toast.success(
        tUi(input.action === 'CHECK_IN' ? 'toast_checkin_recorded' : 'toast_checkout_recorded', { name: logEntry.studentName || logEntry.smartId, smartId: logEntry.smartId }),
        { id: `qr-scanner-${input.action.toLowerCase()}-${logEntry.smartId}` },
      );
    },
    onError: (err) => {
      if (isSoundEnabled) playKioskBeep('warning');
      if (err instanceof QrScannerRequestError) {
        const earlyWarning = parseEarlyShiftError(err.rawMessage);
        if (earlyWarning) {
          setEarlyEntryWarning(earlyWarning);
          setLastScanError(null);
          toast.error(tUi('toast_early_entry_blocked', { name: earlyWarning.studentName, shift: earlyWarning.shiftName, window: earlyWarning.shiftWindow }), { id: `qr-scanner-early-entry-${earlyWarning.smartId}` });
          return;
        }
        const resolved = resolveQrScannerErrorMessage(err, tErrors, 'SCAN_FAILED');
        setLastScanError(resolved);
        toast.error(resolved, { id: 'qr-scanner-live-error' });
        return;
      }
      const fallback = tErrors('SCAN_FAILED');
      setLastScanError(fallback);
      toast.error(fallback, { id: 'qr-scanner-live-error' });
    },
  });

  const handleManualAction = useCallback(
    async (action: 'CHECK_IN' | 'CHECK_OUT', overrideEarly = false, explicitSmartId?: string): Promise<boolean> => {
      const target = overrideEarly
        ? (explicitSmartId?.trim() || earlyEntryWarning?.smartId?.trim() || '')
        : (explicitSmartId?.trim() || manualInput.trim());
      if (!target) {
        const emptyMsg = tUi('toast_empty_input');
        setLastScanError(emptyMsg);
        toast.error(emptyMsg, { id: 'qr-scanner-empty-input' });
        return false;
      }
      setLastScanError(null);
      if (!overrideEarly) {
        const stampKey = `${target.toUpperCase()}:${action}`;
        const now = Date.now();
        if (now - (recentScanTimestampsRef.current.get(stampKey) ?? 0) < MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.SCAN_DEBOUNCE_MS) return false;
        recentScanTimestampsRef.current.set(stampKey, now);
      }
      try { await scanMutation.mutateAsync({ smartId: target, action, overrideEarly }); return true; } catch { return false; }
    },
    [earlyEntryWarning?.smartId, manualInput, scanMutation, tUi],
  );

  const recentScans = recentScansQuery.data ?? [];
  const recentLog = lastScanLog ?? recentScans[0] ?? null;
  const recentErrorKey: ManagerAttendanceQrScannerErrorKey | null = recentScansQuery.isError
    ? resolveQrScannerErrorKey(
        recentScansQuery.error instanceof QrScannerRequestError ? recentScansQuery.error.statusCode : undefined,
        'RECENT_LOAD_FAILED',
        recentScansQuery.error instanceof QrScannerRequestError ? recentScansQuery.error.errorCode : undefined,
      )
    : null;
  const recentErrorMessage: string | null = recentScansQuery.isError
    ? resolveQrScannerErrorMessage(recentScansQuery.error, tErrors, 'RECENT_LOAD_FAILED')
    : null;

  return {
    manualInput, setManualInput, isSoundEnabled, setIsSoundEnabled,
    earlyEntryWarning, setEarlyEntryWarning, recentLog, recentScans,
    lastScanError, clearLastScanError: () => setLastScanError(null),
    isLoading: recentScansQuery.isPending, isError: recentScansQuery.isError,
    recentErrorKey, recentErrorMessage, refetchRecentScans: recentScansQuery.refetch,
    handleManualAction, isScanning: scanMutation.isPending,
  };
}
