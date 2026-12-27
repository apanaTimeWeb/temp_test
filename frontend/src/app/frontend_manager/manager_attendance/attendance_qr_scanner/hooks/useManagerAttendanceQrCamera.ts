'use client';
// RESPONSIBILITY: Manage native getUserMedia + BarcodeDetector live QR scanning, image upload decoding, 3s dedup, and cleanup.

import { MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import type { ManagerAttendanceQrCameraStatus, ManagerAttendanceQrCameraUploadFeedbackKey, QrBarcodeDetectorInstance } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import { getBarcodeDetectorCtor, mapCameraErrorStatus, stopMediaStream } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrCameraHelpers';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useManagerAttendanceQrCamera(onScanDecoded?: (decodedValue: string) => void) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const detectorRef = useRef<QrBarcodeDetectorInstance | null>(null);
  const isMountedRef = useRef(true);
  const isActiveRef = useRef(false);
  const isDetectingRef = useRef(false);
  const lastScanRef = useRef<{ value: string; timestamp: number } | null>(null);
  const onScanDecodedRef = useRef(onScanDecoded);
  onScanDecodedRef.current = onScanDecoded;

  const [status, setStatus] = useState<ManagerAttendanceQrCameraStatus>('idle');
  const [hasDetectorSupport, setHasDetectorSupport] = useState(true);
  const [lastDecodedValue, setLastDecodedValue] = useState<string | null>(null);
  const [uploadFeedbackKey, setUploadFeedbackKey] = useState<ManagerAttendanceQrCameraUploadFeedbackKey | null>(null);

  const emitDecoded = useCallback((rawValue: string) => {
    const value = rawValue.trim();
    if (!value) return;
    const now = Date.now();
    const prev = lastScanRef.current;
    if (prev && prev.value === value && now - prev.timestamp < MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.CAMERA_DEDUP_MS) return;
    lastScanRef.current = { value, timestamp: now };
    if (isMountedRef.current) {
      setLastDecodedValue(value);
      setUploadFeedbackKey(null);
    }
    onScanDecodedRef.current?.(value);
  }, []);

  const stopCamera = useCallback((preserveStatus = false) => {
    isActiveRef.current = false;
    isDetectingRef.current = false;
    if (rafIdRef.current !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = null;
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    if (!preserveStatus && isMountedRef.current) setStatus('idle');
  }, []);

  const getOrCreateDetector = useCallback((): QrBarcodeDetectorInstance | null => {
    if (detectorRef.current) return detectorRef.current;
    const Ctor = getBarcodeDetectorCtor();
    if (!Ctor) return null;
    try {
      detectorRef.current = new Ctor({ formats: ['qr_code'] });
      return detectorRef.current;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const supported = getBarcodeDetectorCtor() !== null;
    setHasDetectorSupport(supported);
    if (!supported) setStatus('unsupported');
    return () => {
      isMountedRef.current = false;
      stopCamera(true);
    };
  }, [stopCamera]);

  const scheduleNextFrame = useCallback(() => {
    if (!isActiveRef.current || !isMountedRef.current) return;
    rafIdRef.current = requestAnimationFrame(() => {
      void (async () => {
        if (!isActiveRef.current || !isMountedRef.current) return;
        const video = videoRef.current;
        const detector = detectorRef.current;
        if (video && detector && !isDetectingRef.current && video.readyState >= 2) {
          isDetectingRef.current = true;
          try {
            const results = await detector.detect(video);
            const raw = results.find((item) => typeof item.rawValue === 'string' && item.rawValue.trim())?.rawValue;
            if (raw && isActiveRef.current && isMountedRef.current) emitDecoded(raw);
          } catch {
            // Transient frame decode failure should not stop active camera stream.
          } finally {
            isDetectingRef.current = false;
          }
        }
        scheduleNextFrame();
      })();
    });
  }, [emitDecoded]);

  const startCamera = useCallback(async () => {
    setUploadFeedbackKey(null);
    if (typeof window !== 'undefined' && window.isSecureContext === false) return setStatus('insecure_context');
    if (!getOrCreateDetector()) {
      setHasDetectorSupport(false);
      return setStatus('unsupported');
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return setStatus('camera_error');
    stopCamera(true);
    isActiveRef.current = true;
    setStatus('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      if (!isMountedRef.current || !isActiveRef.current) return stopMediaStream(stream);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        if (typeof videoRef.current.play === 'function') await videoRef.current.play().catch(() => undefined);
      }
      if (!isMountedRef.current || !isActiveRef.current) return stopCamera(true);
      setStatus('scanning');
      scheduleNextFrame();
    } catch (err) {
      stopCamera(true);
      if (isMountedRef.current) setStatus(mapCameraErrorStatus(err));
    }
  }, [getOrCreateDetector, scheduleNextFrame, stopCamera]);

  const scanImageFile = useCallback(async (file: File) => {
    setUploadFeedbackKey(null);
    const detector = getOrCreateDetector();
    if (!detector || typeof createImageBitmap !== 'function') return setUploadFeedbackKey('camera_upload_unsupported');
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      const results = await detector.detect(bitmap);
      const raw = results.find((item) => typeof item.rawValue === 'string' && item.rawValue.trim())?.rawValue;
      if (raw) emitDecoded(raw);
      else if (isMountedRef.current) setUploadFeedbackKey('camera_upload_no_qr_found');
    } catch {
      if (isMountedRef.current) setUploadFeedbackKey('camera_upload_failed');
    } finally {
      bitmap?.close?.();
    }
  }, [emitDecoded, getOrCreateDetector]);

  return { videoRef, status, hasDetectorSupport, lastDecodedValue, uploadFeedbackKey, startCamera, stopCamera, scanImageFile };
}
