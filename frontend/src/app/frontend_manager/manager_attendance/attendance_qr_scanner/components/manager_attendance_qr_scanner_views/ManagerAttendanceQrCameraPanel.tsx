'use client';
// RESPONSIBILITY: Render live native camera QR scanner, scan-mode selector, image upload scan, and honest fallback panel.

import { useManagerAttendanceQrCamera } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/hooks/useManagerAttendanceQrCamera';
import type {
  ManagerAttendanceQrCameraPanelProps,
  ManagerAttendanceQrCameraScanMode,
  ManagerAttendanceQrCameraStatus,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import { Camera, CameraOff, CheckCircle2, QrCode, Square, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ChangeEvent, useRef, useState } from 'react';

const FALLBACK_KEYS: Partial<
  Record<ManagerAttendanceQrCameraStatus, { title: string; body: string }>
> = {
  unsupported: {
    title: 'camera_fallback_unsupported_title',
    body: 'camera_fallback_unsupported_body',
  },
  permission_denied: {
    title: 'camera_fallback_permission_title',
    body: 'camera_fallback_permission_body',
  },
  insecure_context: {
    title: 'camera_fallback_insecure_title',
    body: 'camera_fallback_insecure_body',
  },
  camera_error: {
    title: 'camera_fallback_device_title',
    body: 'camera_fallback_device_body',
  },
};

export function ManagerAttendanceQrCameraPanel({
  onScanDecoded,
  scanMode,
  onScanModeChange,
  isBusy = false,
}: ManagerAttendanceQrCameraPanelProps) {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [internalMode, setInternalMode] = useState<ManagerAttendanceQrCameraScanMode>('CHECK_IN');
  const activeMode = scanMode ?? internalMode;

  const {
    videoRef,
    status,
    hasDetectorSupport,
    lastDecodedValue,
    uploadFeedbackKey,
    startCamera,
    stopCamera,
    scanImageFile,
  } = useManagerAttendanceQrCamera(onScanDecoded);

  const handleModeSelect = (nextMode: ManagerAttendanceQrCameraScanMode) => {
    setInternalMode(nextMode);
    onScanModeChange?.(nextMode);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void scanImageFile(file);
  };

  const fallbackMeta = FALLBACK_KEYS[status];
  const isRunning = status === 'scanning' || status === 'starting';
  const canStartCamera = hasDetectorSupport && status !== 'unsupported' && status !== 'insecure_context';

  const statusText =
    status === 'starting'
      ? tUi('camera_status_starting')
      : status === 'scanning'
        ? tUi('camera_status_scanning')
        : fallbackMeta
          ? tUi(fallbackMeta.title)
          : tUi('camera_status_idle');

  return (
    <section
      className="bg-card border border-border rounded-2xl p-6 shadow-card flex flex-col justify-between gap-4"
      aria-labelledby="manager-qr-camera-panel-title"
      data-testid="manager-qr-camera-panel"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-text-primary" id="manager-qr-camera-panel-title">
              {tUi('camera_panel_title')}
            </h2>
            <p className="text-xs text-text-secondary mt-1">{tUi('camera_panel_desc')}</p>
          </div>
          {fallbackMeta ? (
            <CameraOff size={22} className="text-warning-text shrink-0" aria-hidden="true" />
          ) : (
            <Camera size={22} className="text-primary-text shrink-0" aria-hidden="true" />
          )}
        </div>

        <div
          className="grid grid-cols-2 gap-2"
          role="group"
          aria-label={tUi('camera_mode_group_aria')}
        >
          {(['CHECK_IN', 'CHECK_OUT'] as const).map((mode) => {
            const isSelected = activeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleModeSelect(mode)}
                data-testid={mode === 'CHECK_IN' ? 'manager-qr-camera-mode-checkin' : 'manager-qr-camera-mode-checkout'}
                className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isSelected
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-text-secondary border-border hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                {tUi(mode === 'CHECK_IN' ? 'camera_mode_checkin' : 'camera_mode_checkout')}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative w-full max-w-sm aspect-square mx-auto rounded-2xl overflow-hidden bg-surface border-2 border-border">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          aria-label={tUi('camera_video_aria')}
          data-testid="manager-qr-camera-video"
          className={`w-full h-full object-cover ${status === 'scanning' ? 'block' : 'hidden'}`}
        />

        {status !== 'scanning' && fallbackMeta && (
          <div
            className="w-full h-full flex flex-col items-center justify-center gap-3 p-5 text-center"
            data-testid="manager-qr-camera-fallback"
          >
            <CameraOff size={36} className="text-warning-text shrink-0" aria-hidden="true" />
            <p className="text-sm font-bold text-text-primary">{tUi(fallbackMeta.title)}</p>
            <p className="text-xs text-text-secondary">{tUi(fallbackMeta.body)}</p>
            <p className="text-xs font-medium text-warning-text bg-warning-bg border border-warning rounded-lg px-3 py-2">
              {tUi('camera_fallback_desk_hint')}
            </p>
          </div>
        )}

        {status !== 'scanning' && !fallbackMeta && (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-5 text-center">
            <QrCode size={40} className="text-text-secondary" aria-hidden="true" />
            <p className="text-xs text-text-secondary font-medium">{statusText}</p>
          </div>
        )}

        <div className="absolute top-3.5 left-3.5 w-6 h-6 border-primary border-t-[3px] border-l-[3px] rounded-tl pointer-events-none" aria-hidden="true" />
        <div className="absolute top-3.5 right-3.5 w-6 h-6 border-primary border-t-[3px] border-r-[3px] rounded-tr pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-3.5 left-3.5 w-6 h-6 border-primary border-b-[3px] border-l-[3px] rounded-bl pointer-events-none" aria-hidden="true" />
        <div className="absolute bottom-3.5 right-3.5 w-6 h-6 border-primary border-b-[3px] border-r-[3px] rounded-br pointer-events-none" aria-hidden="true" />
      </div>

      <div className="space-y-3">
        <div
          aria-live="polite"
          data-testid="manager-qr-camera-status"
          className={`rounded-xl border px-3 py-2 text-xs min-h-11 flex items-center gap-2 ${
            uploadFeedbackKey
              ? 'border-warning bg-warning-bg text-warning-text'
              : lastDecodedValue
                ? 'border-success bg-success-bg text-success-text'
                : 'border-border bg-surface-highlight text-text-secondary'
          }`}
        >
          {lastDecodedValue && !uploadFeedbackKey && (
            <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
          )}
          <span className="break-all">
            {uploadFeedbackKey
              ? tUi(uploadFeedbackKey)
              : lastDecodedValue
                ? tUi('camera_status_last_scan', { code: lastDecodedValue })
                : statusText}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {isRunning ? (
            <button
              type="button"
              onClick={() => stopCamera()}
              data-testid="manager-qr-camera-stop-btn"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-danger bg-danger-bg text-danger-text px-4 py-2.5 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <Square size={14} aria-hidden="true" />
              <span>{tUi('camera_stop_btn')}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!canStartCamera || isBusy}
              onClick={() => void startCamera()}
              data-testid="manager-qr-camera-start-btn"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary text-on-primary px-4 py-2.5 text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <Camera size={15} aria-hidden="true" />
              <span>{tUi('camera_start_btn')}</span>
            </button>
          )}

          <input id="man-attendance-qr-camera-panel-file" name="man-attendance-qr-camera-panel-file"
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={!hasDetectorSupport || isBusy}
            onChange={handleFileChange}
            aria-label={tUi('camera_upload_aria')}
            data-testid="manager-qr-camera-upload-input"
            className="sr-only"
          />
          <button
            type="button"
            disabled={!hasDetectorSupport || isBusy}
            onClick={() => fileInputRef.current?.click()}
            data-testid="manager-qr-camera-upload-btn"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card text-text-primary px-4 py-2.5 text-xs font-semibold hover:bg-surface-hover cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <Upload size={15} aria-hidden="true" />
            <span>{tUi('camera_upload_btn')}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
