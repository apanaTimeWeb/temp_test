import '@testing-library/jest-dom/vitest';
import {
  fetchManagerQrRecentScans,
  scanManagerAttendanceQr,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import ManagerAttendanceQrScannerPage from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrScannerPage';
import { MANAGER_ATTENDANCE_QR_SCANNER_SCENARIOS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/mocks/scenarios/manager_attendance_qr_scanner.scenarios';
import { ManagerAttendanceQrScannerHarness } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/tests/harness/ManagerAttendanceQrScannerHarness';
import { QrScannerRequestError } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerErrorHelpers';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ id: 'mgr-1', role: 'manager', tenantId: 'lib-1', branchId: 'br-1' }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock('@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api', () => ({
  fetchManagerQrRecentScans: vi.fn(async () => []),
  scanManagerAttendanceQr: vi.fn(async ({ smartId, overrideEarly }: { smartId: string; overrideEarly?: boolean }) => {
    if (smartId.toUpperCase() === 'LIB-005' && !overrideEarly) {
      return MANAGER_ATTENDANCE_QR_SCANNER_SCENARIOS.early_shift_conflict;
    }
    return {
      success: true,
      message: 'OK',
      requestId: 'req-qr-1',
      data: {
        studentName: smartId.toUpperCase() === 'LIB-005' ? 'Vikas' : 'Rahul Sharma',
        smartId,
        seatCode: 'A-12',
        shiftName: smartId.toUpperCase() === 'LIB-005' ? 'Evening (18:00 - 22:00)' : 'Morning (06:00 - 14:00)',
        inTime: '08:30',
        overrideApplied: Boolean(overrideEarly),
      },
    };
  }),
  verifyManagerAttendanceQr: vi.fn(),
}));

const mockedFetchRecent = vi.mocked(fetchManagerQrRecentScans);
const mockedScan = vi.mocked(scanManagerAttendanceQr);

describe('ManagerAttendanceQrScannerKioskAndEarlyShift', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    mockedFetchRecent.mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
  });

  it('launches locked kiosk mode using an ephemeral manager-set session PIN (no hardcoded 1234)', async () => {
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrScannerPage />
      </ManagerAttendanceQrScannerHarness>,
    );

    const sessionPinInput = await screen.findByPlaceholderText('Lock PIN (4-6 digits)');
    expect(screen.queryByText(/1234/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Quick Test/i)).not.toBeInTheDocument();

    // Empty or invalid PIN must NOT launch kiosk mode
    fireEvent.click(screen.getByRole('button', { name: /Launch Locked Kiosk Mode/i }));
    expect(screen.queryByText(/Kiosk Tablet Mode Active \(Locked\)/i)).not.toBeInTheDocument();
    fireEvent.change(sessionPinInput, { target: { value: '12ab' } });
    fireEvent.click(screen.getByRole('button', { name: /Launch Locked Kiosk Mode/i }));
    expect(screen.queryByText(/Kiosk Tablet Mode Active \(Locked\)/i)).not.toBeInTheDocument();

    fireEvent.change(sessionPinInput, { target: { value: '7410' } });
    fireEvent.click(screen.getByRole('button', { name: /Launch Locked Kiosk Mode/i }));

    expect(await screen.findByText(/Kiosk Tablet Mode Active \(Locked\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/Gate Hardware Decoder Connected/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Exit Kiosk/i }));
    expect(screen.getByRole('heading', { name: /Session Unlock PIN/i })).toBeInTheDocument();
    const unlockInput = screen.getByPlaceholderText('Enter session PIN');

    // Default hardcoded PIN must NOT unlock
    fireEvent.change(unlockInput, { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: /^Unlock$/i }));
    expect(screen.getByText(/Kiosk Tablet Mode Active \(Locked\)/i)).toBeInTheDocument();

    // Manager-configured ephemeral session PIN unlocks
    fireEvent.change(unlockInput, { target: { value: '7410' } });
    fireEvent.click(screen.getByRole('button', { name: /^Unlock$/i }));
    await screen.findByText(/Desk \/ Barcode Gate Check-In/i);
    expect(screen.queryByText(/Kiosk Tablet Mode Active \(Locked\)/i)).not.toBeInTheDocument();
  });

  it('triggers Early Shift Entry warning when backend returns conflict and allows Manager Override', async () => {
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrScannerPage />
      </ManagerAttendanceQrScannerHarness>,
    );

    const input = await screen.findByPlaceholderText('Enter Smart ID or scan barcode...');
    fireEvent.change(input, { target: { value: 'LIB-005' } });
    fireEvent.click(screen.getByRole('button', { name: /Verify Check-In/i }));

    expect(await screen.findByText(/Early Shift Entry Restriction Detected/i)).toBeInTheDocument();
    expect(screen.getByText(/Reject Entry \(Keep Gate Closed\)/i)).toBeInTheDocument();
    const overrideBtn = screen.getByRole('button', { name: /Manager Override \(Allow Exceptional Entry\)/i });

    // Mutating input after warning must NOT override the wrong student!
    fireEvent.change(input, { target: { value: 'LIB-999' } });
    fireEvent.click(overrideBtn);
    expect(await screen.findByText(/Gate Check-In Verified/i)).toBeInTheDocument();
    expect(screen.getByText(/Manager Override: Approved Early Entry/i)).toBeInTheDocument();
    expect(mockedScan).toHaveBeenCalledTimes(2);
    expect(mockedScan.mock.calls[1]?.[0]?.smartId).toBe('LIB-005');
  });

  it('renders Hindi locale cleanly without raw keys', async () => {
    render(
      <ManagerAttendanceQrScannerHarness locale="hi">
        <ManagerAttendanceQrScannerPage />
      </ManagerAttendanceQrScannerHarness>,
    );

    expect(await screen.findByText('डेस्क / बारकोड गेट चेक-इन')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'लॉक्ड कियोस्क मोड खोलें' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'चेक-इन सत्यापित करें' })).toBeInTheDocument();
  });

  it('renders safe localized error banner on 500 without leaking raw SQL/backend message', async () => {
    mockedFetchRecent.mockRejectedValueOnce(
      new QrScannerRequestError(500, 'INTERNAL_ERROR', 'SELECT * FROM secret_qr_table failed'),
    );

    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrScannerPage />
      </ManagerAttendanceQrScannerHarness>,
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('The QR scanner service is temporarily unavailable. Please try again.')).toBeInTheDocument();
    expect(screen.queryByText(/secret_qr_table/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
