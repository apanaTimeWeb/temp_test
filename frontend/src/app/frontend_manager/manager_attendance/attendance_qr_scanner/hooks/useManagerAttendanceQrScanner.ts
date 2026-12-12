'use client';
// DATA FLOW: attendance_qr_scanner page -> this hook -> attendance_qr_scanner.api -> backend; handles live QR scans & early shift warnings.

import { scanManagerAttendanceQr } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import { MANAGER_QR_SCANNER_DEMO_MEMBERS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/config/manager_attendance_qr_scanner.demo_data';
import {
  evaluateEarlyShiftEntry,
  playKioskBeep,
  STUDENT_SHIFT_SCHEDULE,
  type EarlyEntryWarningData,
  type QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

export function useManagerAttendanceQrScanner(initialSmartId: string) {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [manualInput, setManualInput] = useState(initialSmartId);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [earlyEntryWarning, setEarlyEntryWarning] = useState<EarlyEntryWarningData | null>(null);
  const [recentLog, setRecentLog] = useState<QrRecentScanLog | null>(null);

  const handleManualAction = useCallback(
    (action: 'CHECK_IN' | 'CHECK_OUT', overrideEarly = false) => {
      const query = manualInput.trim().toLowerCase();
      if (!query) {
        toast.error('Please enter a student Smart ID, Barcode, or Name.', { id: 'qr-scanner-empty-input' });
        return;
      }

      if (!isDemoMode) {
        void scanManagerAttendanceQr({ smartId: manualInput.trim(), action })
          .then((res) => {
            if (!res.success || !res.data) {
              if (isSoundEnabled) playKioskBeep('warning');
              toast.error(res.message || 'QR scan failed.', { id: 'qr-scanner-live-error' });
              return;
            }
            const d = res.data;
            if (isSoundEnabled) playKioskBeep('success');
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const studentName = String(d.studentName ?? d.memberName ?? manualInput.trim());
            const resolvedSmartId = String(d.smartId ?? d.memberCode ?? manualInput.trim().toUpperCase());
            setRecentLog({
              studentName,
              smartId: resolvedSmartId,
              seat: String(d.seatCode ?? d.seat ?? '—'),
              shift: String(d.shiftName ?? d.shift ?? '—'),
              action,
              time,
              warningNote: overrideEarly ? 'Manager Override: Approved Early Entry' : undefined,
            });
            setEarlyEntryWarning(null);
            setManualInput('');
            toast.success(`${action === 'CHECK_IN' ? 'Check-In' : 'Check-Out'} recorded for ${studentName} (${resolvedSmartId}) at ${time}!`, {
              id: `qr-scanner-${action.toLowerCase()}-${resolvedSmartId}`,
            });
          })
          .catch(() => {
            if (isSoundEnabled) playKioskBeep('warning');
            toast.error('Unable to reach QR scanner service.', { id: 'qr-scanner-live-error' });
          });
        return;
      }

      const matched = MANAGER_QR_SCANNER_DEMO_MEMBERS.find(
        (s) => s.id.toLowerCase() === query || s.name.toLowerCase().includes(query) || s.phone.includes(query),
      );
      const studentName = matched ? matched.name : `Student (${manualInput.trim()})`;
      const resolvedSmartId = matched ? matched.id : manualInput.trim().toUpperCase();
      const seat = matched?.seat || 'Seat A-12';
      const shiftInfo = STUDENT_SHIFT_SCHEDULE[resolvedSmartId];
      const shift = shiftInfo ? `${shiftInfo.shiftName} (${shiftInfo.shiftWindow})` : matched?.shift || 'Morning (06:00 - 14:00)';
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (action === 'CHECK_IN' && !overrideEarly) {
        const warning = evaluateEarlyShiftEntry(resolvedSmartId, studentName);
        if (warning) {
          if (isSoundEnabled) playKioskBeep('warning');
          setEarlyEntryWarning(warning);
          toast.error(
            `Early Shift Entry Restricted: ${studentName} is assigned to ${warning.shiftName} shift (${warning.shiftWindow}). Scan at ${warning.currentTimeStr} blocked.`,
            { id: `qr-scanner-early-entry-${resolvedSmartId}` },
          );
          return;
        }
      }

      if (isSoundEnabled) playKioskBeep('success');
      setRecentLog({
        studentName,
        smartId: resolvedSmartId,
        seat,
        shift,
        action,
        time,
        warningNote: overrideEarly ? 'Manager Override: Approved Early Entry' : undefined,
      });
      setEarlyEntryWarning(null);
      setManualInput('');
      toast.success(
        `${action === 'CHECK_IN' ? 'Check-In' : 'Check-Out'} recorded for ${studentName} (${resolvedSmartId}) at ${time}!`,
        { id: `qr-scanner-${action === 'CHECK_IN' ? 'checkin' : 'checkout'}-${resolvedSmartId}` },
      );
    },
    [isDemoMode, isSoundEnabled, manualInput],
  );

  return {
    isDemoMode,
    manualInput,
    setManualInput,
    isSoundEnabled,
    setIsSoundEnabled,
    earlyEntryWarning,
    setEarlyEntryWarning,
    recentLog,
    handleManualAction,
  };
}
