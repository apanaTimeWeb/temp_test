import '@testing-library/jest-dom/vitest';
import { ManagerAttendanceAbsenteeDetailsModal } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeDetailsModal';
import { createManagerAbsenteeReportAbsenteeColumns } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_table_parts/ManagerAttendanceAbsenteeReportColumns';
import { ManagerAttendanceAbsenteeReportHarness } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/tests/harness/ManagerAttendanceAbsenteeReportHarness';
import type { ManagerAttendanceAbsenteeReportSampleAbsentee } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

describe('ManagerAttendanceAbsenteeExcusedLeave', () => {
  const mockAbsentee: ManagerAttendanceAbsenteeReportSampleAbsentee = {
    id: '550e8400-e29b-41d4-a716-446655440102',
    name: 'Sneha Patel',
    initials: 'SP',
    smartId: 'SL-004',
    shift: 'Morning',
    daysAbsent: 8,
    lastSeen: '2026-04-04',
    parentPhone: '+91 9700005678',
    parentEmail: 'parent2@email.com',
    notified: false,
    excused: false,
  };

  it('renders leave approval option in Details Modal and invokes onMarkExcused with masked phone', () => {
    const handleMarkExcused = vi.fn();

    render(
      <ManagerAttendanceAbsenteeReportHarness locale="en">
        <ManagerAttendanceAbsenteeDetailsModal
          isOpen={true}
          absentee={mockAbsentee}
          onClose={vi.fn()}
          onSendWhatsApp={vi.fn()}
          onMarkExcused={handleMarkExcused}
          onRevokeExcused={vi.fn()}
        />
      </ManagerAttendanceAbsenteeReportHarness>,
    );

    // Phone must be masked in UI (no raw 9700005678 visible)
    expect(screen.queryByText(/9700005678/)).toBeNull();
    expect(screen.getByText(/5678/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('+ Mark as Excused Leave'));
    const durationInput = screen.getByPlaceholderText('e.g. 10 Days');
    fireEvent.change(durationInput, { target: { value: '10 Days' } });
    fireEvent.click(screen.getByText('Approve & Mark Excused'));

    expect(handleMarkExcused).toHaveBeenCalledWith(
      'SL-004',
      'Visiting Village / Hometown (10 Days)',
      '10 Days',
    );
  });

  it('renders Excused Leave badge in column cell renderer when student is excused', () => {
    const excusedAbsentee: ManagerAttendanceAbsenteeReportSampleAbsentee = {
      ...mockAbsentee,
      excused: true,
      leaveReason: 'Visiting Village (10 Days)',
    };

    const cols = createManagerAbsenteeReportAbsenteeColumns(
      {
        student: 'Student',
        smartId: 'Smart ID',
        shift: 'Shift',
        daysAbsent: 'Days Absent',
        days: 'days',
        lastSeen: 'Last Seen',
        parentContact: 'Parent Contact',
        actions: 'Actions',
        samplePreviouslyNotified: 'Notified',
        excusedLeave: 'Excused Leave',
        approved: 'Approved',
        whatsappButton: 'WhatsApp',
        viewProfileAria: (name) => `View ${name}`,
        emailParentAria: (name) => `Email ${name}`,
        whatsappAria: (name) => `WhatsApp ${name}`,
        locale: 'en',
      },
      { Morning: 'Morning' },
      () => 'badge-danger',
    );

    const daysCol = cols.find((c) => c.field === 'daysAbsent');
    const rendered = daysCol?.cellRenderer?.({ value: 8, data: excusedAbsentee });
    const { container } = render(<div>{rendered}</div>);
    expect(container.textContent).toContain('Excused Leave');
    expect(container.textContent).toContain('Visiting Village (10 Days)');
  });
});
