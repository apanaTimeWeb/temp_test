import '@testing-library/jest-dom/vitest';
import { ManagerAttendanceQrCameraPanel } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrCameraPanel';
import { ManagerAttendanceQrScannerHarness } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/tests/harness/ManagerAttendanceQrScannerHarness';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type RafCallback = (time: number) => void;

describe('ManagerAttendanceQrCameraPanel', () => {
  const originalBarcodeDetector = (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector;
  const originalMediaDevices = navigator.mediaDevices;
  const originalCreateImageBitmap = globalThis.createImageBitmap;
  const originalRaf = window.requestAnimationFrame;
  const originalCancelRaf = window.cancelAnimationFrame;

  let rafCallbacks: Map<number, RafCallback>;
  let nextRafId: number;
  let cancelRafMock: ReturnType<typeof vi.fn>;

  const createMockStream = () => {
    const track1 = { stop: vi.fn() } as unknown as MediaStreamTrack;
    const track2 = { stop: vi.fn() } as unknown as MediaStreamTrack;
    return {
      stream: { getTracks: () => [track1, track2] } as unknown as MediaStream,
      track1,
      track2,
    };
  };

  const flushRaf = async () => {
    const entries = Array.from(rafCallbacks.entries());
    rafCallbacks.clear();
    for (const [, cb] of entries) {
      await act(async () => {
        cb(performance.now());
        await Promise.resolve();
        await Promise.resolve();
      });
    }
  };

  beforeEach(() => {
    rafCallbacks = new Map();
    nextRafId = 1;
    cancelRafMock = vi.fn((id: number) => {
      rafCallbacks.delete(id);
    });
    window.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      const id = nextRafId++;
      rafCallbacks.set(id, cb);
      return id;
    });
    window.cancelAnimationFrame = cancelRafMock as unknown as typeof window.cancelAnimationFrame;
    Object.defineProperty(HTMLMediaElement.prototype, 'play', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'readyState', {
      configurable: true,
      get: () => 2,
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    if (originalBarcodeDetector === undefined) {
      delete (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector;
    } else {
      (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector = originalBarcodeDetector;
    }
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    globalThis.createImageBitmap = originalCreateImageBitmap;
    window.requestAnimationFrame = originalRaf;
    window.cancelAnimationFrame = originalCancelRaf;
  });

  it('renders honest fallback when BarcodeDetector is unavailable (EN & HI)', () => {
    delete (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector;

    const { unmount } = render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrCameraPanel />
      </ManagerAttendanceQrScannerHarness>,
    );

    const fallbackEn = screen.getByTestId('manager-qr-camera-fallback');
    expect(fallbackEn).toBeInTheDocument();
    expect(within(fallbackEn).getByText('Browser QR scanner unavailable')).toBeInTheDocument();
    expect(within(fallbackEn).getByText(/USB\/manual desk scanner console/i)).toBeInTheDocument();
    expect(screen.getByTestId('manager-qr-camera-start-btn')).toBeDisabled();
    expect(screen.getByTestId('manager-qr-camera-upload-input')).toBeDisabled();
    unmount();

    render(
      <ManagerAttendanceQrScannerHarness locale="hi">
        <ManagerAttendanceQrCameraPanel />
      </ManagerAttendanceQrScannerHarness>,
    );

    const fallbackHi = screen.getByTestId('manager-qr-camera-fallback');
    expect(within(fallbackHi).getByText('ब्राउज़र QR स्कैनर उपलब्ध नहीं है')).toBeInTheDocument();
    expect(within(fallbackHi).getByText(/USB\/मैन्युअल डेस्क स्कैनर कंसोल/i)).toBeInTheDocument();
  });

  it('detects QR via native BarcodeDetector mock and applies 3s dedup cooldown', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T10:00:00.000Z'));

    const detectMock = vi.fn().mockResolvedValue([{ rawValue: 'LIB-101' }]);
    class MockBarcodeDetector {
      detect = detectMock;
    }
    (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector = MockBarcodeDetector;

    const { stream } = createMockStream();
    const getUserMediaMock = vi.fn().mockResolvedValue(stream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    const onScanDecoded = vi.fn();
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrCameraPanel onScanDecoded={onScanDecoded} />
      </ManagerAttendanceQrScannerHarness>,
    );

    await act(async () => {
      fireEvent.click(screen.getByTestId('manager-qr-camera-start-btn'));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(getUserMediaMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('manager-qr-camera-stop-btn')).toBeInTheDocument();

    // First read fires immediately
    await flushRaf();
    expect(onScanDecoded).toHaveBeenCalledTimes(1);
    expect(onScanDecoded).toHaveBeenLastCalledWith('LIB-101');
    expect(screen.getByTestId('manager-qr-camera-status')).toHaveTextContent('Last scanned: LIB-101');

    // Same QR within 3 seconds is deduplicated
    vi.advanceTimersByTime(1000);
    await flushRaf();
    expect(onScanDecoded).toHaveBeenCalledTimes(1);

    // Different QR bypasses dedup immediately
    detectMock.mockResolvedValue([{ rawValue: 'LIB-102' }]);
    await flushRaf();
    expect(onScanDecoded).toHaveBeenCalledTimes(2);
    expect(onScanDecoded).toHaveBeenLastCalledWith('LIB-102');

    // Same QR again after 3s cooldown fires
    detectMock.mockResolvedValue([{ rawValue: 'LIB-101' }]);
    vi.advanceTimersByTime(3100);
    await flushRaf();
    expect(onScanDecoded).toHaveBeenCalledTimes(3);
    expect(onScanDecoded).toHaveBeenLastCalledWith('LIB-101');
  });

  it('stops all MediaStream tracks and cancels requestAnimationFrame on Stop and unmount', async () => {
    class MockBarcodeDetector {
      detect = vi.fn().mockResolvedValue([]);
    }
    (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector = MockBarcodeDetector;

    const first = createMockStream();
    const second = createMockStream();
    const getUserMediaMock = vi
      .fn()
      .mockResolvedValueOnce(first.stream)
      .mockResolvedValueOnce(second.stream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    const { unmount } = render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrCameraPanel />
      </ManagerAttendanceQrScannerHarness>,
    );

    // Start then click Stop
    fireEvent.click(screen.getByTestId('manager-qr-camera-start-btn'));
    await waitFor(() => expect(screen.getByTestId('manager-qr-camera-stop-btn')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('manager-qr-camera-stop-btn'));
    expect(first.track1.stop).toHaveBeenCalledTimes(1);
    expect(first.track2.stop).toHaveBeenCalledTimes(1);
    expect(cancelRafMock).toHaveBeenCalled();

    // Start again then unmount
    fireEvent.click(screen.getByTestId('manager-qr-camera-start-btn'));
    await waitFor(() => expect(screen.getByTestId('manager-qr-camera-stop-btn')).toBeInTheDocument());

    unmount();
    expect(second.track1.stop).toHaveBeenCalledTimes(1);
    expect(second.track2.stop).toHaveBeenCalledTimes(1);
  });

  it('supports Upload QR Image decoding via createImageBitmap and closes bitmap', async () => {
    const detectMock = vi.fn().mockResolvedValue([{ rawValue: 'LIB-202' }]);
    class MockBarcodeDetector {
      detect = detectMock;
    }
    (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector = MockBarcodeDetector;

    const closeMock = vi.fn();
    globalThis.createImageBitmap = vi.fn().mockResolvedValue({ close: closeMock } as unknown as ImageBitmap);

    const onScanDecoded = vi.fn();
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrCameraPanel onScanDecoded={onScanDecoded} />
      </ManagerAttendanceQrScannerHarness>,
    );

    const input = screen.getByTestId('manager-qr-camera-upload-input');
    const file = new File(['qr-bytes'], 'card.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(onScanDecoded).toHaveBeenCalledWith('LIB-202'));
    expect(detectMock).toHaveBeenCalledTimes(1);
    expect(closeMock).toHaveBeenCalledTimes(1);
  });

  it('shows honest permission denied fallback and forwards scan mode changes', async () => {
    class MockBarcodeDetector {
      detect = vi.fn().mockResolvedValue([]);
    }
    (window as Window & { BarcodeDetector?: unknown }).BarcodeDetector = MockBarcodeDetector;

    const deniedError = new Error('Permission denied');
    deniedError.name = 'NotAllowedError';
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(deniedError) },
    });

    const onScanModeChange = vi.fn();
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrCameraPanel scanMode="CHECK_IN" onScanModeChange={onScanModeChange} />
      </ManagerAttendanceQrScannerHarness>,
    );

    fireEvent.click(screen.getByTestId('manager-qr-camera-mode-checkout'));
    expect(onScanModeChange).toHaveBeenCalledWith('CHECK_OUT');

    fireEvent.click(screen.getByTestId('manager-qr-camera-start-btn'));
    const fallback = await screen.findByTestId('manager-qr-camera-fallback');
    expect(within(fallback).getByText('Camera permission denied')).toBeInTheDocument();
  });
});
