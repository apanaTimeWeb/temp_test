import { fireEvent,render,screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe,expect,it,vi } from 'vitest';
import enMessages from '@/app/frontend_admin/admin_finance/finance_auto_suspend/locales/admin_finance_auto_suspend_en.json';
import hiMessages from '@/app/frontend_admin/admin_finance/finance_auto_suspend/locales/admin_finance_auto_suspend_hi.json';
import { AdminFinanceAutoSuspendConfirmModal } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendConfirmModal';
import { AdminFinanceAutoSuspendKioskModal } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendKioskModal';
import { AdminFinanceAutoSuspendTable } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendTable';
import { AdminFinanceAutoSuspendWhatsAppModal } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendWhatsAppModal';
import type { AdminFinanceAutoSuspendSuspendedStudent } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import { filterAndSortSuspendedStudents } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendExport';
import { mapSuspendedMemberRow } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendMapper';

describe('AdminFinanceAutoSuspend Components', () => {
  const sampleDefaulters: AdminFinanceAutoSuspendSuspendedStudent[] = [
    {
      id: 1,
      studentId: 101,
      studentName: 'Rahul Kumar',
      smartId: 'STU101',
      seat: 'A-12',
      shift: 'Morning',
      daysOverdue: 14,
      suspendedSince: '2026-03-28',
      phone: '9876543210',
      duesAmount: 1800,
      planName: 'Monthly Morning',
      branch: 'Downtown Central',
    },
    {
      id: 2,
      studentId: 102,
      studentName: 'Priya Singh',
      smartId: 'STU102',
      seat: 'B-05',
      shift: 'Evening',
      daysOverdue: 9,
      suspendedSince: '2026-04-02',
      phone: '9876543211',
      duesAmount: 1400,
      planName: 'Monthly Evening',
      branch: 'Downtown Central',
    },
  ];

  it('renders turnstile gate simulator with merged locale keys and shows ACCESS DENIED for suspended student', () => {
    const handleClose = vi.fn();

    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <AdminFinanceAutoSuspendKioskModal
          isOpen={true}
          onClose={handleClose}
          suspendedStudents={sampleDefaulters}
          initialStudent={sampleDefaulters[0]}
        />
      </NextIntlClientProvider>
    );

    expect(screen.getByText('Test Gate QR Kiosk')).toBeInTheDocument();
    expect(screen.getByTestId('kiosk-simulation-banner')).toHaveTextContent('Simulation Mode — Local Preview Only');

    const scanBtn = screen.getByTestId('kiosk-simulate-scan-btn');
    expect(scanBtn).toHaveTextContent('Gate Test');
    fireEvent.click(scanBtn);

    const deniedBox = screen.getByTestId('kiosk-access-denied-box');
    expect(deniedBox).toBeInTheDocument();
    expect(screen.getByText(/SEAT ACCESS SUSPENDED/i)).toBeInTheDocument();
    expect(screen.getByText(/14 days unpaid overdue fee/i)).toBeInTheDocument();
    expect(screen.getByText('Student Details:')).toBeInTheDocument();
    expect(screen.getByText('Seat & Shift:')).toBeInTheDocument();
    expect(screen.getByText('Pending Dues:')).toBeInTheDocument();
    expect(screen.getByText('Branch:')).toBeInTheDocument();

    rerender(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <AdminFinanceAutoSuspendKioskModal
          isOpen={true}
          onClose={handleClose}
          suspendedStudents={sampleDefaulters}
          initialStudent={sampleDefaulters[0]}
        />
      </NextIntlClientProvider>
    );
    expect(screen.getByText('गेट क्यूआर कियोस्क टेस्ट')).toBeInTheDocument();
    expect(screen.getByTestId('kiosk-simulation-banner')).toHaveTextContent('सिमुलेशन मोड — केवल स्थानीय पूर्वावलोकन');
    expect(screen.getByTestId('kiosk-simulate-scan-btn')).toHaveTextContent('गेट परीक्षण');
    expect(screen.getByText('छात्र विवरण:')).toBeInTheDocument();
    expect(screen.getByText('सीट और शिफ्ट:')).toBeInTheDocument();
    expect(screen.getByText('बकाया राशि:')).toBeInTheDocument();
    expect(screen.getByText('शाखा:')).toBeInTheDocument();
  });

  it('renders defaulters table with sortable columns and action triggers', () => {
    const onToggleSort = vi.fn();
    const onSendReminder = vi.fn();
    const onRestoreStudent = vi.fn();
    const onTestKioskScan = vi.fn();

    render(
      <AdminFinanceAutoSuspendTable
        filtered={sampleDefaulters}
        paginated={sampleDefaulters}
        totalRows={2}
        startItem={1}
        endItem={2}
        pageSize={10}
        effectivePage={0}
        pageCount={1}
        sortField={null}
        sortDirection="asc"
        onToggleSort={onToggleSort}
        onPageSizeChange={vi.fn()}
        onPrevPage={vi.fn()}
        onNextPage={vi.fn()}
        onSendReminder={onSendReminder}
        onRestoreStudent={onRestoreStudent}
        onTestKioskScan={onTestKioskScan}
        shiftLabels={{ Morning: 'Morning', Evening: 'Evening' }}
        labels={{
          student: 'Student Details',
          seat: 'Seat & Shift',
          shift: 'Shift',
          branch: 'Branch',
          dues: 'Pending Dues',
          daysOverdue: 'Overdue Duration',
          suspendedSince: 'Suspended Since',
          actions: 'Actions',
          noStudents: 'No students found',
        }}
      />
    );

    expect(screen.getAllByText('Rahul Kumar').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Priya Singh').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/14 Days Due/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/₹1,800/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText('••••••3210').length).toBeGreaterThan(0);

    // Click restore on first student
    const restoreButtons = screen.getAllByRole('button', { name: /Restore/i });
    fireEvent.click(restoreButtons[0]);
    expect(onRestoreStudent).toHaveBeenCalledWith(sampleDefaulters[0]);

    // Click whatsapp reminder
    const whatsappButtons = screen.getAllByRole('button', { name: /WhatsApp/i });
    fireEvent.click(whatsappButtons[0]);
    expect(onSendReminder).toHaveBeenCalledWith(sampleDefaulters[0]);
  });

  it('preserves branchId, planName, and dynamic currency without fabricating fallback dues or phones', () => {
    const uuidMap: Record<number, string> = {};
    const mapped = mapSuspendedMemberRow(
      {
        id: 'mem-1',
        name: 'Karan Mehta',
        memberCode: 'MEM-77',
        phone: '',
        branchId: 'branch-north',
        branchName: 'North Wing',
        planName: 'Night Owl',
        seatNumber: 'C-09',
        shiftName: 'Night',
        duesAmount: 0,
        currency: 'USD',
        daysOverdue: 16,
        updatedAt: '2026-04-05T10:00:00Z',
      },
      0,
      undefined,
      uuidMap,
    );

    expect(mapped.branchId).toBe('branch-north');
    expect(mapped.planName).toBe('Night Owl');
    expect(mapped.currency).toBe('USD');
    expect(mapped.duesAmount).toBe(0);

    const { filtered } = filterAndSortSuspendedStudents([mapped], {
      searchQuery: '',
      shiftFilter: 'all',
      overdueFilter: 'all',
      isAllBranches: false,
      selectedBranch: { id: 'branch-south', name: 'Wing' },
      sortField: null,
      sortDirection: 'asc',
    });
    expect(filtered).toHaveLength(0);

    render(
      <AdminFinanceAutoSuspendWhatsAppModal
        isOpen={true}
        student={mapped}
        onClose={vi.fn()}
        onSentSuccess={vi.fn()}
      />,
    );

    expect(screen.getByDisplayValue('')).toHaveAttribute('id', 'admin-wa-phone-input');
    expect(screen.queryByDisplayValue('9876543210')).toBeNull();
    expect(screen.queryByText(/1,500/)).toBeNull();
  });

  it('renders confirmation modal safely for run and restore actions with Cancel and Confirm callbacks', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const { rerender } = render(
      <AdminFinanceAutoSuspendConfirmModal isOpen={true} variant="run" title="Run Auto-Suspend Check?" description="Scan Main branch?" confirmLabel="Confirm & Run" cancelLabel="Cancel" isBusy={false} onCancel={onCancel} onConfirm={onConfirm} />,
    );
    fireEvent.click(screen.getByTestId('admin_finance_auto_suspend-confirm-cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('admin_finance_auto_suspend-confirm-submit'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    rerender(
      <AdminFinanceAutoSuspendConfirmModal isOpen={true} variant="restore" title="Restore Member Access?" description="Restore Rahul?" confirmLabel="Confirm Restore" cancelLabel="Cancel" isBusy={false} onCancel={onCancel} onConfirm={onConfirm} />,
    );
    expect(screen.getByTestId('admin_finance_auto_suspend-confirm-restore')).toBeInTheDocument();
  });
});
