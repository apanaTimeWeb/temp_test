// RESPONSIBILITY: Browser capability detection, media track cleanup, and error classification helpers for native QR camera scanning.

import type {
  ManagerAttendanceQrCameraStatus,
  QrBarcodeDetectorConstructor,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';

export function getBarcodeDetectorCtor(): QrBarcodeDetectorConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & { BarcodeDetector?: QrBarcodeDetectorConstructor };
  return typeof win.BarcodeDetector === 'function' ? win.BarcodeDetector : null;
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export function mapCameraErrorStatus(err: unknown): ManagerAttendanceQrCameraStatus {
  const name =
    err instanceof Error || (typeof err === 'object' && err !== null && 'name' in err)
      ? String((err as { name?: unknown }).name ?? '')
      : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'permission_denied';
  }
  if (name === 'SecurityError') {
    return 'insecure_context';
  }
  return 'camera_error';
}
