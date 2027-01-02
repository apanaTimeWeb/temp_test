'use client';
// RESPONSIBILITY: Render the top-level QR Scanner reception desk console, persisted scans list, and locked kiosk launcher.

import { ManagerAttendanceQrCameraPanel } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrCameraPanel';
import { ManagerAttendanceQrEarlyWarningBanner } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrEarlyWarningBanner';
import { ManagerAttendanceQrKioskOverlay } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrKioskOverlay';
import { ManagerAttendanceQrRecentScans } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrRecentScans';
import { ManagerAttendanceQrScannerLoadingState } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrScannerLoadingState';
import { ManagerAttendanceQrScannerSectionErrorBoundary } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrScannerSectionErrorBoundary';
import { MANAGER_ATTENDANCE_QR_SCANNER_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/config/manager_attendance_qr_scanner.url_config';
import { MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import { useManagerAttendanceQrKioskLock } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/hooks/useManagerAttendanceQrKioskLock';
import { useManagerAttendanceQrScanner } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/hooks/useManagerAttendanceQrScanner';
import type { EarlyEntryWarningData, ManagerAttendanceQrCameraScanMode } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import type { ManagerAttendanceQrScannerMainProps } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerMainTypes';
import { displayValue } from '@/lib/display_value';
import { AlertCircle, ArrowRightLeft, CheckCircle2, ChevronRight, Eye, EyeOff, Lock, Maximize2, Search, UserCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';

export type { EarlyEntryWarningData };

export default function ManagerAttendanceQrScannerPage({
  view,
  id,
  smartId,
}: ManagerAttendanceQrScannerMainProps) {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');
  const tErrors = useTranslations('manager.manager_qr_scanner.errors');
  const [cameraScanMode, setCameraScanMode] = useState<ManagerAttendanceQrCameraScanMode>('CHECK_IN');
  const [showSessionPin, setShowSessionPin] = useState(false);

  const {
    isKioskMode, isUnlockModalOpen, setIsUnlockModalOpen,
    sessionLockPin, setSessionLockPin, unlockPin, setUnlockPin,
    hasSessionPin, handleLaunchKiosk, verifyOverridePin, handleUnlockKiosk,
  } = useManagerAttendanceQrKioskLock((key, values) => tUi(key, values));

  const {
    manualInput, setManualInput, isSoundEnabled, setIsSoundEnabled,
    earlyEntryWarning, setEarlyEntryWarning, recentLog, recentScans,
    lastScanError, clearLastScanError,
    isLoading, isError, recentErrorKey, recentErrorMessage, refetchRecentScans,
    handleManualAction, isScanning,
  } = useManagerAttendanceQrScanner(smartId || id || '');

  if (isLoading && recentScans.length === 0) {
    return (
      <div className="p-4 sm:p-6" data-route-view={view} data-route-id={id}>
        <ManagerAttendanceQrScannerLoadingState />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6" data-route-view={view} data-route-id={id}>
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary uppercase tracking-wider" aria-label={tUi('breadcrumb_aria')}>
        <Link href={MANAGER_ATTENDANCE_QR_SCANNER_ROUTES.attendance} className="text-text-secondary hover:text-text-primary no-underline">{tUi('attendance')}</Link>
        <ChevronRight size={12} className="opacity-60" aria-hidden="true" />
        <span>{tUi('qr_scanner')}</span>
      </nav>

      {isError && (
        <div
          role="alert"
          className="rounded-xl border border-danger bg-danger-bg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-danger-text">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            <span>{recentErrorMessage || tErrors(recentErrorKey ?? 'RECENT_LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetchRecentScans()}
            className="inline-flex min-h-11 items-center justify-center px-3.5 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer self-start sm:self-auto"
          >
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-text-primary tracking-tight leading-tight m-0">{tUi('qr_scanner')}</h1>
          <p className="text-sm text-text-secondary mt-1.5">
            {tUi('student_qr_verification_requires_a_real_camera_decoder_i_9222b3')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <div className="relative">
            <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <label htmlFor="kiosk-session-pin-input" className="sr-only">
              {tUi('session_pin_label')}
            </label>
            <input
              id="kiosk-session-pin-input"
              name="kioskSessionPin"
              type={showSessionPin ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="new-password"
              maxLength={6}
              placeholder={tUi('session_pin_placeholder')}
              value={sessionLockPin}
              onChange={(e) => setSessionLockPin(e.target.value)}
              className="min-h-11 w-full sm:w-64 pl-9 pr-11 rounded-xl border border-border bg-card text-xs text-text-primary font-mono outline-none focus:border-border-focus"
            />
            <button
              type="button"
              onClick={() => setShowSessionPin((prev) => !prev)}
              aria-label={tUi(showSessionPin ? 'hide_session_pin' : 'show_session_pin')}
              aria-pressed={showSessionPin}
              className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-r-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              {showSessionPin ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleLaunchKiosk()}
            className="inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm motion-safe:transition-colors cursor-pointer whitespace-nowrap"
            title={tUi('launch_kiosk_title')}
          >
            <Maximize2 size={15} aria-hidden="true" />
            <span>{tUi('launch_kiosk')}</span>
          </button>
        </div>
      </div>

      {earlyEntryWarning && (
        <ManagerAttendanceQrEarlyWarningBanner
          warning={earlyEntryWarning}
          onDismiss={() => setEarlyEntryWarning(null)}
          onOverride={(targetSmartId) => void handleManualAction('CHECK_IN', true, targetSmartId)}
          isBusy={isScanning}
        />
      )}

      <ManagerAttendanceQrScannerSectionErrorBoundary
        sectionName="desk-and-camera"
        title={tErrors('MODULE_ERROR')}
        body={tErrors('GENERIC_BODY')}
        retryLabel={tErrors('RETRY')}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ManagerAttendanceQrCameraPanel
            scanMode={cameraScanMode}
            onScanModeChange={setCameraScanMode}
            isBusy={isScanning}
            onScanDecoded={(decodedValue) => {
              setManualInput(decodedValue);
              void handleManualAction(cameraScanMode, false, decodedValue);
            }}
          />

          <section className="bg-card border border-border rounded-2xl p-6 shadow-card flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <UserCheck size={20} className="text-primary-text shrink-0" aria-hidden="true" />
                  <h2 className="text-base font-bold text-text-primary break-words">{tUi('desk_console_title')}</h2>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-success-bg text-success-text border border-success whitespace-nowrap shrink-0">
                  {tUi('live_reception_badge')}
                </span>
              </div>

              <p className="text-xs text-text-secondary">{tUi('desk_console_desc')}</p>

              <div className="space-y-2">
                <label htmlFor="manual-scan-input" className="text-xs font-semibold text-text-primary block">
                  {tUi('manual_input_label')}
                </label>
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
                  <input
                    maxLength={MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.SMART_ID_MAX}
                    id="manual-scan-input"
                    name="manualScanInput"
                    type="text"
                    placeholder={tUi('manual_input_placeholder')}
                    value={manualInput}
                    onChange={(e) => { setManualInput(e.target.value); if (lastScanError) clearLastScanError(); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleManualAction('CHECK_IN');
                      }
                    }}
                    className="min-h-11 pl-9 pr-3 text-xs w-full font-mono rounded-xl border border-border bg-surface-highlight text-text-primary outline-none focus:border-border-focus focus:bg-card"
                    autoFocus
                  />
                </div>
              </div>

              {lastScanError && (
                <div
                  role="alert"
                  data-testid="qr-scanner-scan-error"
                  className="flex items-start gap-2 rounded-xl border border-danger bg-danger-bg px-3.5 py-2.5 text-xs font-semibold text-danger-text"
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{lastScanError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => handleManualAction('CHECK_IN')}
                  className="min-h-11 rounded-xl bg-primary text-on-primary text-xs font-bold py-2.5 px-4 flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <UserCheck size={15} aria-hidden="true" />
                  <span>{tUi('action_verify_checkin')}</span>
                </button>
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => handleManualAction('CHECK_OUT')}
                  className="min-h-11 rounded-xl border border-border bg-card text-text-primary text-xs font-semibold py-2.5 px-4 flex items-center justify-center gap-1.5 hover:border-danger hover:text-danger-text cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <ArrowRightLeft size={15} aria-hidden="true" />
                  <span>{tUi('action_record_checkout')}</span>
                </button>
              </div>
            </div>

            {recentLog && (
              <div className="mt-6 p-4 rounded-xl border border-border bg-surface-highlight space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                      recentLog.action === 'CHECK_IN'
                        ? 'bg-success-bg text-success-text border-success'
                        : 'bg-warning-bg text-warning-text border-warning'
                    }`}
                  >
                    <CheckCircle2 size={12} aria-hidden="true" />
                    <span>{tUi(recentLog.action === 'CHECK_IN' ? 'badge_checkin_verified' : 'badge_checkout_logged')}</span>
                  </span>
                  <span className="text-xs text-text-secondary font-mono">{displayValue(recentLog.time)}</span>
                </div>
                <p className="text-sm font-bold text-text-primary">{displayValue(recentLog.studentName)}</p>
                {recentLog.overrideApplied && (
                  <p className="text-xs font-semibold text-warning-text">{tUi('override_applied_note')}</p>
                )}
                <div className="grid grid-cols-2 gap-2 text-xs text-text-secondary font-mono pt-1">
                  <span>{tUi('label_smart_id')}: <strong className="text-text-primary">{displayValue(recentLog.smartId)}</strong></span>
                  <span>{tUi('label_seat')}: <strong className="text-text-primary">{displayValue(recentLog.seat)}</strong></span>
                </div>
              </div>
            )}
          </section>
        </div>
      </ManagerAttendanceQrScannerSectionErrorBoundary>

      <ManagerAttendanceQrRecentScans recentScans={recentScans} />

      {isKioskMode && (
        <ManagerAttendanceQrKioskOverlay
          manualInput={manualInput}
          onManualInputChange={setManualInput}
          isSoundEnabled={isSoundEnabled}
          onToggleSound={() => setIsSoundEnabled((prev) => !prev)}
          isUnlockModalOpen={isUnlockModalOpen}
          onOpenUnlockModal={() => setIsUnlockModalOpen(true)}
          onCloseUnlockModal={() => {
            setIsUnlockModalOpen(false);
            setUnlockPin('');
          }}
          hasSessionPin={hasSessionPin}
          unlockPin={unlockPin}
          onUnlockPinChange={setUnlockPin}
          onUnlockKiosk={() => void handleUnlockKiosk()}
          onVerifyOverridePin={verifyOverridePin}
          earlyEntryWarning={earlyEntryWarning}
          onDismissWarning={() => setEarlyEntryWarning(null)}
          recentLog={recentLog}
          onAction={handleManualAction}
          isScanning={isScanning}
        />
      )}
    </div>
  );
}
