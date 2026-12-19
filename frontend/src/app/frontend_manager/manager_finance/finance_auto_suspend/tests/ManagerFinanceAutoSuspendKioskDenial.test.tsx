import '@testing-library/jest-dom/vitest';
import ManagerFinanceAutoSuspendKioskModal from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendKioskModal';
import messages from '@/app/frontend_manager/manager_finance/finance_auto_suspend/locales/manager_finance_auto_suspend_domain_en.json';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

describe('Module 19: Auto Suspend - QR Kiosk Block Sync & Access Denied Simulation', () => {
  const sampleSuspended = [
    {
      id: 101,
      studentId: 101,
      studentName: 'Rahul Kumar',
      smartId: 'STU101',
      seat: 'A-12',
      shift: 'Morning',
      daysOverdue: 14,
      suspendedSince: '2026-03-28',
    },
  ];

  const renderModal = (props: React.ComponentProps<typeof ManagerFinanceAutoSuspendKioskModal>) =>
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerFinanceAutoSuspendKioskModal {...props} />
      </NextIntlClientProvider>,
    );

  it('triggers bright red ACCESS DENIED screen and alert buzzer for suspended student', () => {
    const handleClose = vi.fn();

    renderModal({
      isOpen: true,
      onClose: handleClose,
      suspendedStudents: sampleSuspended,
      initialStudent: sampleSuspended[0],
    });

    expect(screen.getByText('Entrance Gate QR Kiosk Simulator')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('simulate-kiosk-scan-btn'));

    expect(screen.getByTestId('kiosk-access-denied-screen')).toBeInTheDocument();
    expect(screen.getByText('ACCESS DENIED - CONTACT DESK')).toBeInTheDocument();
    expect(screen.getByText(/Turnstile Flap Barred \(100% Synced\)/)).toBeInTheDocument();
    expect(screen.getByText(/Audio Alert Buzzer Ringing At Entrance/)).toBeInTheDocument();
  });

  it('triggers ACCESS GRANTED for active regular student', () => {
    renderModal({
      isOpen: true,
      onClose: vi.fn(),
      suspendedStudents: sampleSuspended,
    });

    fireEvent.click(screen.getByTestId('kiosk-student-select'));
    fireEvent.click(screen.getByText(/Vikram Malhotra/));
    fireEvent.click(screen.getByTestId('simulate-kiosk-scan-btn'));

    expect(screen.getByTestId('kiosk-access-granted-screen')).toBeInTheDocument();
    expect(screen.getByText('ACCESS GRANTED - WELCOME')).toBeInTheDocument();
    expect(screen.getByText(/Turnstile Gate Flap Opened/)).toBeInTheDocument();
  });
});
