import '@testing-library/jest-dom/vitest';
import ManagerFinanceAutoSuspendKioskModal from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendKioskModal';
import messages from '@/app/frontend_manager/manager_finance/finance_auto_suspend/locales/manager_finance_auto_suspend_domain_en.json';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

const SUSPENDED_UUID = '55555555-5555-4555-8555-555555555555';
const ACTIVE_UUID = '66666666-6666-4666-8666-666666666666';

describe('Module 19: Auto Suspend - Live Server QR Kiosk Check', () => {
  const sampleSuspended = [
    {
      id: 101,
      backendId: SUSPENDED_UUID,
      studentId: 101,
      studentName: 'Rahul Kumar',
      smartId: 'STU101',
      seat: 'A-12',
      shift: 'Morning',
      daysOverdue: 14,
      suspendedSince: '2026-03-28',
      status: 'SUSPENDED' as const,
    },
  ];

  const renderModal = (props: React.ComponentProps<typeof ManagerFinanceAutoSuspendKioskModal>) =>
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerFinanceAutoSuspendKioskModal {...props} />
      </NextIntlClientProvider>,
    );

  it('triggers red ACCESS DENIED screen when server kiosk-check denies suspended member', async () => {
    const onCheckGate = vi.fn().mockResolvedValue({
      success: true,
      message: 'KIOSK_CHECK_COMPLETED',
      requestId: 'req-1',
      data: {
        memberId: SUSPENDED_UUID,
        allowed: false,
        reason: 'MEMBER_SUSPENDED',
        status: 'SUSPENDED',
        daysOverdue: 14,
        hasActivePaymentPromise: false,
        suspendedSince: '2026-03-28',
        isBlacklisted: false,
      },
    });

    renderModal({
      isOpen: true,
      onClose: vi.fn(),
      suspendedStudents: sampleSuspended,
      initialStudent: sampleSuspended[0],
      onCheckGate,
    });

    expect(screen.getByText('Entrance Gate QR Kiosk Simulator')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('simulate-kiosk-scan-btn'));

    await waitFor(() => expect(screen.getByTestId('kiosk-access-denied-screen')).toBeInTheDocument());
    expect(onCheckGate).toHaveBeenCalledWith(SUSPENDED_UUID);
    expect(screen.getByText('ACCESS DENIED - CONTACT DESK')).toBeInTheDocument();
    expect(screen.getByText(/Turnstile Flap Barred \(100% Synced\)/)).toBeInTheDocument();
    expect(screen.getByText(/Audio Alert Buzzer Ringing At Entrance/)).toBeInTheDocument();
  });

  it('triggers ACCESS GRANTED when server kiosk-check grants active member (including promise exemption)', async () => {
    const activeStudent = {
      id: 202,
      backendId: ACTIVE_UUID,
      studentId: 202,
      studentName: 'Ananya Verma',
      smartId: 'STU202',
      seat: 'B-04',
      shift: 'Morning',
      daysOverdue: 2,
      suspendedSince: '—',
      status: 'EXPIRED' as const,
      feeStatus: 'DUE' as const,
    };
    const onCheckGate = vi.fn().mockResolvedValue({
      success: true,
      message: 'KIOSK_CHECK_COMPLETED',
      requestId: 'req-2',
      data: {
        memberId: ACTIVE_UUID,
        allowed: true,
        reason: 'PAYMENT_PROMISE_EXEMPTION',
        status: 'EXPIRED',
        daysOverdue: 2,
        hasActivePaymentPromise: true,
        suspendedSince: null,
        isBlacklisted: false,
      },
    });

    renderModal({
      isOpen: true,
      onClose: vi.fn(),
      suspendedStudents: [...sampleSuspended, activeStudent],
      onCheckGate,
    });

    fireEvent.click(screen.getByTestId('kiosk-student-select'));
    fireEvent.click(screen.getByText(/Ananya Verma/));
    fireEvent.click(screen.getByTestId('simulate-kiosk-scan-btn'));

    await waitFor(() => expect(screen.getByTestId('kiosk-access-granted-screen')).toBeInTheDocument());
    expect(onCheckGate).toHaveBeenCalledWith(ACTIVE_UUID);
    expect(screen.getByText('ACCESS GRANTED - WELCOME')).toBeInTheDocument();
    expect(screen.getByText(/Turnstile Gate Flap Opened/)).toBeInTheDocument();
  });

  it('shows honest error state when server kiosk-check fails (never fakes allow/deny)', async () => {
    const onCheckGate = vi.fn().mockResolvedValue({
      success: false,
      data: null,
      message: 'Server temporarily unavailable',
      errorCode: 'SERVICE_UNAVAILABLE',
      statusCode: 503,
      requestId: 'req-err',
    });

    renderModal({
      isOpen: true,
      onClose: vi.fn(),
      suspendedStudents: sampleSuspended,
      initialStudent: sampleSuspended[0],
      onCheckGate,
    });

    fireEvent.click(screen.getByTestId('simulate-kiosk-scan-btn'));
    await waitFor(() => expect(screen.getByTestId('kiosk-error-screen')).toBeInTheDocument());
    expect(screen.queryByTestId('kiosk-access-denied-screen')).not.toBeInTheDocument();
    expect(screen.queryByTestId('kiosk-access-granted-screen')).not.toBeInTheDocument();
  });

  it('disables scan and shows honest empty hint when no live students are available', () => {
    renderModal({
      isOpen: true,
      onClose: vi.fn(),
      suspendedStudents: [],
    });

    expect(screen.getByTestId('kiosk-no-students-hint')).toBeInTheDocument();
    expect(screen.getByTestId('simulate-kiosk-scan-btn')).toBeDisabled();
  });
});
