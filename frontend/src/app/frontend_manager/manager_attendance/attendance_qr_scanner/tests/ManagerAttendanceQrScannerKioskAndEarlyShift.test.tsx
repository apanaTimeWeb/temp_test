import { fireEvent,render,screen } from '@testing-library/react';
import { afterEach,beforeEach,describe,expect,it,vi } from 'vitest';
import { ManagerAttendanceQrScannerHarness } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/tests/harness/ManagerAttendanceQrScannerHarness';
import ManagerAttendanceQrScannerPage from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrScannerPage';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api', () => ({
  fetchManagerQrRecentScans: vi.fn(async () => []),
  scanManagerAttendanceQr: vi.fn(
    async ({ smartId, overrideEarly }: { smartId: string; overrideEarly?: boolean }) => {
      if (smartId.toUpperCase() === 'LIB-005' && !overrideEarly) {
        return {
          success: false,
          data: null,
          requestId: 'req-qr-early',
          statusCode: 409,
          message: '[EARLY_SHIFT]|Vikas|LIB-005|Evening|18:00 - 22:00|08:30 AM|9.5',
        };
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
          overrideApplied: Boolean(overrideEarly),
        },
      };
    },
  ),
}));

describe('ManagerAttendanceQrScannerKioskAndEarlyShift', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('launches full-screen locked kiosk mode and exits only with correct PIN', async () => {
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrScannerPage />
      </ManagerAttendanceQrScannerHarness>
    );

    // Click "Launch Locked Kiosk Mode"
    const kioskBtn = await screen.findByRole('button', { name: /Launch Locked Kiosk Mode/i });
    fireEvent.click(kioskBtn);

    // Should now display the locked kiosk screen
    expect(screen.getByText(/Kiosk Tablet Mode Active \(Locked\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Point QR Code or Tap Card/i)).toBeInTheDocument();

    // Click "Exit Kiosk"
    const exitBtn = screen.getByRole('button', { name: /Exit Kiosk/i });
    fireEvent.click(exitBtn);

    // PIN prompt should appear
    expect(screen.getByText(/Admin Unlock PIN/i)).toBeInTheDocument();
    const pinInput = screen.getByPlaceholderText('Enter PIN (1234)');

    // Enter wrong PIN
    fireEvent.change(pinInput, { target: { value: '9999' } });
    const unlockBtn = screen.getByRole('button', { name: /^Unlock$/i });
    fireEvent.click(unlockBtn);

    // Still in Kiosk mode
    expect(screen.getByText(/Kiosk Tablet Mode Active \(Locked\)/i)).toBeInTheDocument();

    // Enter correct PIN
    fireEvent.change(pinInput, { target: { value: '1234' } });
    fireEvent.click(unlockBtn);

    // Kiosk mode exited, back to desk view
    expect(screen.queryByText(/Kiosk Tablet Mode Active \(Locked\)/i)).not.toBeInTheDocument();
  });

  it('triggers Early Shift Entry warning when evening student scans in the morning and allows Manager Override', async () => {
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrScannerPage />
      </ManagerAttendanceQrScannerHarness>
    );

    const input = await screen.findByPlaceholderText(/e\.g\. LIB-001/i);
    // LIB-005 is assigned to Evening Shift (18:00 - 22:00)
    fireEvent.change(input, { target: { value: 'LIB-005' } });

    const checkInBtn = screen.getByRole('button', { name: /Verify Check-In/i });
    fireEvent.click(checkInBtn);

    // Warning dialog should appear from backend shift restriction response
    expect(
      await screen.findByText(/Early Shift Entry Restriction Detected/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Evening Shift/i)).toBeInTheDocument();
    expect(screen.getByText(/Reject Entry \(Keep Gate Closed\)/i)).toBeInTheDocument();
    const overrideBtn = screen.getByRole('button', {
      name: /Manager Override \(Allow Exceptional Entry\)/i,
    });
    expect(overrideBtn).toBeInTheDocument();

    fireEvent.click(overrideBtn);
    expect(await screen.findByText(/GATE CHECK-IN VERIFIED/i)).toBeInTheDocument();
    expect(screen.getByText(/Manager Override: Approved Early Entry/i)).toBeInTheDocument();
  });

  it('allows Morning shift student normal check-in without early entry warning', async () => {
    render(
      <ManagerAttendanceQrScannerHarness>
        <ManagerAttendanceQrScannerPage />
      </ManagerAttendanceQrScannerHarness>
    );

    const input = await screen.findByPlaceholderText(/e\.g\. LIB-001/i);
    // LIB-001 is assigned to Morning Shift
    fireEvent.change(input, { target: { value: 'LIB-001' } });

    const checkInBtn = screen.getByRole('button', { name: /Verify Check-In/i });
    fireEvent.click(checkInBtn);

    // No warning dialog
    expect(
      screen.queryByText(/Early Shift Entry Restriction Detected/i)
    ).not.toBeInTheDocument();
    expect(await screen.findByText(/GATE CHECK-IN VERIFIED/i)).toBeInTheDocument();
  });
});
