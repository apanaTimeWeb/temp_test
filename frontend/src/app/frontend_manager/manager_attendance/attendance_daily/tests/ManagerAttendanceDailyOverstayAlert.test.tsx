import '@testing-library/jest-dom/vitest';
import { ManagerAttendanceDailyKpis } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyKpis';
import { ManagerAttendanceDailyStudentRow } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_widgets/ManagerAttendanceDailyStudentRow';
import { ManagerAttendanceDailyHarness } from '@/app/frontend_manager/manager_attendance/attendance_daily/tests/harness/ManagerAttendanceDailyHarness';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

describe('ManagerAttendanceDailyOverstayAlert', () => {
  it('renders prominent red highlight and Overstay Alert badge preserving real minutes', () => {
    const mockStudent: Student = {
      id: '1',
      smartId: 'SL-001',
      name: 'Rahul Sharma',
      initials: 'RS',
      shift: 'Morning',
      consecutiveAbsent: 0,
      status: 'present',
      inTime: '06:15',
      outTime: '',
      seat: 'Seat A-14',
      isOverstay: true,
      overstayMinutes: 90,
      shiftEnd: '14:00 (2:00 PM)',
    };
    const handleEvict = vi.fn();

    render(
      <ManagerAttendanceDailyHarness locale="en">
        <ManagerAttendanceDailyStudentRow
          student={mockStudent}
          onStatusChange={vi.fn()}
          onFieldChange={vi.fn()}
          onEvictOverstay={handleEvict}
        />
      </ManagerAttendanceDailyHarness>,
    );

    expect(screen.getByText('Overstay Alert')).toBeInTheDocument();
    expect(screen.getByText(/\+90m overstay/i)).toBeInTheDocument();
    expect(screen.getByText(/Seat A-14/i)).toBeInTheDocument();

    const evictBtn = screen.getByRole('button', { name: /Evict \/ Vacate Seat/i });
    fireEvent.click(evictBtn);
    expect(handleEvict).toHaveBeenCalledWith(mockStudent);
  });

  it('preserves 0 overstay minutes without fake 90m fallback', () => {
    const mockStudent: Student = {
      id: '2',
      smartId: 'SL-002',
      name: 'Kiran Rao',
      initials: 'KR',
      shift: 'Morning',
      consecutiveAbsent: 0,
      status: 'present',
      inTime: '06:00',
      outTime: '',
      isOverstay: true,
      overstayMinutes: 0,
      shiftEnd: '14:00',
    };

    render(
      <ManagerAttendanceDailyHarness locale="en">
        <ManagerAttendanceDailyStudentRow
          student={mockStudent}
          onStatusChange={vi.fn()}
          onFieldChange={vi.fn()}
        />
      </ManagerAttendanceDailyHarness>,
    );

    expect(screen.getByText(/\+0m overstay/i)).toBeInTheDocument();
    expect(screen.queryByText(/\+90m/)).toBeNull();
  });

  it('renders Overstay Alerts KPI card reflecting count of overstaying students', () => {
    const students: Student[] = [
      { id: '1', smartId: 'SL-001', name: 'Rahul Sharma', initials: 'RS', shift: 'Morning', consecutiveAbsent: 0, status: 'present', inTime: '06:15', outTime: '', isOverstay: true, overstayMinutes: 90 },
      { id: '2', smartId: 'SL-002', name: 'Priya Verma', initials: 'PV', shift: 'Morning', consecutiveAbsent: 0, status: 'present', inTime: '07:00', outTime: '13:00', isOverstay: false },
    ];

    render(
      <ManagerAttendanceDailyHarness locale="en">
        <ManagerAttendanceDailyKpis
          filtered={students}
          dateLabel="Today"
          shift="Morning"
          shiftLabel={(s) => s}
          present={2}
          absent={0}
          late={0}
          marked={2}
        />
      </ManagerAttendanceDailyHarness>,
    );

    expect(screen.getByText('Overstay Alerts')).toBeInTheDocument();
    expect(screen.getByText('Exceeding shift end window')).toBeInTheDocument();
  });

  it('includes late members in presence rate and hides turnover item once verified', async () => {
    const { isStudentInTurnoverQueue } = await import('@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyMapping');
    expect(isStudentInTurnoverQueue({ id: '1', smartId: 'S1', name: 'A', initials: 'A', shift: 'Morning', consecutiveAbsent: 0, status: 'present', inTime: '08:00', outTime: '14:00', isTurnoverVerified: false })).toBe(true);
    expect(isStudentInTurnoverQueue({ id: '1', smartId: 'S1', name: 'A', initials: 'A', shift: 'Morning', consecutiveAbsent: 0, status: 'present', inTime: '08:00', outTime: '14:00', isTurnoverVerified: true })).toBe(false);

    const students: Student[] = [
      { id: '1', smartId: 'SL-001', name: 'A', initials: 'A', shift: 'Morning', consecutiveAbsent: 0, status: 'present', inTime: '06:15', outTime: '' },
      { id: '2', smartId: 'SL-002', name: 'B', initials: 'B', shift: 'Morning', consecutiveAbsent: 0, status: 'late', inTime: '07:00', outTime: '' },
    ];
    render(
      <ManagerAttendanceDailyHarness locale="en">
        <ManagerAttendanceDailyKpis filtered={students} dateLabel="Today" shift="Morning" shiftLabel={(s) => s} present={1} absent={0} late={1} marked={2} />
      </ManagerAttendanceDailyHarness>,
    );
    expect(screen.getByText('100% attendance rate')).toBeInTheDocument();
  });
});
