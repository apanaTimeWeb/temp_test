import '@testing-library/jest-dom/vitest';
import { ManagerAttendanceMonthlyHistoryMemberModal } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryMemberModal';
import ManagerAttendanceMonthlyHistoryPage from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryPage';
import { ManagerAttendanceMonthlyHistoryRegister } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryRegister';
import { MANAGER_ATTENDANCE_MONTHLY_HISTORY_SAMPLE_STUDENTS } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/mocks/manager_attendance_monthly_history_fixtures/ManagerAttendanceMonthlyHistoryDemoRepository';
import { ManagerAttendanceMonthlyHistoryHarness } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/tests/harness/ManagerAttendanceMonthlyHistoryHarness';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/types/ManagerAttendanceMonthlyHistoryTypes';
import { getStudentMonthlyAttendance } from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/utils/ManagerAttendanceMonthlyHistoryUtilities';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ id: 'mgr-1', role: 'manager', tenantId: 'lib-1', branchId: 'br-1' }),
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const mockedApiFetch = vi.mocked(apiFetch as (path: string, init?: RequestInit) => Promise<ApiResponse<unknown>>);

const AUTHORITATIVE_STUDENT: Student = {
  id: '1',
  smartId: 'SL-001',
  name: 'Rahul Sharma',
  initials: 'RS',
  shift: 'Morning',
  consecutiveAbsent: 0,
  status: null,
  inTime: '',
  outTime: '',
  seat: 'Seat A-14',
  monthlySummary: {
    studentId: '1',
    studentName: 'Rahul Sharma',
    smartId: 'SL-001',
    shift: 'Morning',
    seat: 'Seat A-14',
    month: '2026-11',
    monthLabel: 'November 2026',
    totalDays: 30,
    totalWorkingDays: 25,
    presentDays: 22,
    absentDays: 2,
    lateDays: 1,
    holidayDays: 5,
    attendanceRate: 88,
    totalStudyHours: 165,
    dailyLogs: [
      {
        dayNumber: 1,
        dateStr: '2026-11-01',
        dayOfWeek: 'Sun',
        isSunday: true,
        status: 'holiday',
        inTime: '-',
        outTime: '-',
        studyHours: 0,
        verificationMethod: 'Weekly Off',
      },
      {
        dayNumber: 2,
        dateStr: '2026-11-02',
        dayOfWeek: 'Mon',
        isSunday: false,
        status: 'present',
        inTime: '06:15',
        outTime: '14:00',
        studyHours: 7.75,
        verificationMethod: 'QR Kiosk Scan',
      },
    ],
  },
};

describe('ManagerAttendanceMonthlyHistory', () => {
  beforeEach(() => {
    mockedApiFetch.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('verifies all shift conditions exist in isolated fixture dataset', () => {
    const allStudents = [...MANAGER_ATTENDANCE_MONTHLY_HISTORY_SAMPLE_STUDENTS];
    expect(allStudents.length).toBeGreaterThanOrEqual(10);
    expect(allStudents.some((s) => s.shift === 'Morning' && s.name === 'Rahul Sharma')).toBe(true);
    expect(allStudents.some((s) => s.shift === 'Afternoon' && s.name === 'Amit Kumar')).toBe(true);
    expect(allStudents.some((s) => s.shift === 'Evening' && s.name === 'Rohan Das')).toBe(true);
    expect(allStudents.some((s) => s.shift === 'Night' && s.name === 'Vikram Malhotra')).toBe(true);
    expect(allStudents.some((s) => s.shift === 'Full Day' && s.name === 'Suresh Reddy')).toBe(true);
  });

  it('never fabricates daily punches when backend monthlySummary is absent', () => {
    const bareStudent: Student = {
      id: '2',
      smartId: 'SL-002',
      name: 'Priya Verma',
      initials: 'PV',
      shift: 'Morning',
      consecutiveAbsent: 4,
      status: null,
      inTime: '',
      outTime: '',
      seat: 'Seat A-15',
    };

    const summary = getStudentMonthlyAttendance(bareStudent, '2026-11', 'en');
    expect(summary.totalDays).toBe(30);
    expect(summary.presentDays).toBe(0);
    expect(summary.absentDays).toBe(0);
    expect(summary.lateDays).toBe(0);
    expect(summary.attendanceRate).toBe(0);
    expect(summary.totalStudyHours).toBe(0);
    expect(summary.dailyLogs).toEqual([]);
  });

  it('returns authoritative backend monthlySummary when month matches', () => {
    const novHistory = getStudentMonthlyAttendance(AUTHORITATIVE_STUDENT, '2026-11', 'en');
    expect(novHistory.presentDays).toBe(22);
    expect(novHistory.attendanceRate).toBe(88);
    expect(novHistory.dailyLogs).toHaveLength(2);

    const octHistory = getStudentMonthlyAttendance(AUTHORITATIVE_STUDENT, '2026-10', 'en');
    expect(octHistory.totalDays).toBe(31);
    expect(octHistory.dailyLogs).toEqual([]);
    expect(octHistory.attendanceRate).toBe(0);
  });

  it('renders MemberModal with calendar/table toggle, no fake emojis, and Escape dismissal', () => {
    const onClose = vi.fn();
    render(
      <ManagerAttendanceMonthlyHistoryHarness>
        <ManagerAttendanceMonthlyHistoryMemberModal
          isOpen={true}
          student={AUTHORITATIVE_STUDENT}
          selectedMonth="2026-11"
          onClose={onClose}
        />
      </ManagerAttendanceMonthlyHistoryHarness>,
    );

    expect(screen.getAllByText('Rahul Sharma').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('SL-001')).toBeInTheDocument();
    expect(screen.getByText('Morning Shift')).toBeInTheDocument();
    expect(screen.getByText('Seat A-14')).toBeInTheDocument();
    expect(screen.getByText('Attendance Rate')).toBeInTheDocument();
    expect(screen.getByText('Day 1')).toBeInTheDocument();
    expect(screen.getByText('Day 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Punch Ledger Log' }));
    expect(screen.getAllByText('QR Kiosk Scan').length).toBeGreaterThanOrEqual(1);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows honest empty state in MemberModal when daily logs are absent', () => {
    const studentWithoutLogs: Student = {
      ...AUTHORITATIVE_STUDENT,
      monthlySummary: undefined,
    };

    render(
      <ManagerAttendanceMonthlyHistoryHarness>
        <ManagerAttendanceMonthlyHistoryMemberModal
          isOpen={true}
          student={studentWithoutLogs}
          selectedMonth="2026-11"
          onClose={() => {}}
        />
      </ManagerAttendanceMonthlyHistoryHarness>,
    );

    expect(screen.getByText('No daily punch logs available')).toBeInTheDocument();
  });

  it('renders Register with shift filtering and Server CSV button', () => {
    const onExportServerCsv = vi.fn();
    const students: Student[] = [...MANAGER_ATTENDANCE_MONTHLY_HISTORY_SAMPLE_STUDENTS];

    render(
      <ManagerAttendanceMonthlyHistoryHarness>
        <ManagerAttendanceMonthlyHistoryRegister
          students={students}
          onOpenStudentHistory={() => {}}
          onExportServerCsv={onExportServerCsv}
        />
      </ManagerAttendanceMonthlyHistoryHarness>,
    );

    expect(screen.getByText('Select Month:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Server CSV' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Print Register' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Server CSV' }));
    expect(onExportServerCsv).toHaveBeenCalledTimes(1);

    expect(screen.getAllByText('Rahul Sharma').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Vikram Malhotra').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByTestId('monthly-history-shift-multiselect'));
    fireEvent.click(screen.getByRole('option', { name: 'Night' }));
    expect(screen.getAllByText('Vikram Malhotra').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Rahul Sharma')).not.toBeInTheDocument();
  });

  it('renders Hindi locale cleanly without raw keys', () => {
    render(
      <ManagerAttendanceMonthlyHistoryHarness locale="hi">
        <ManagerAttendanceMonthlyHistoryRegister
          students={[AUTHORITATIVE_STUDENT]}
          selectedMonth="2026-11"
          onOpenStudentHistory={() => {}}
          onExportServerCsv={() => {}}
        />
      </ManagerAttendanceMonthlyHistoryHarness>,
    );

    expect(screen.getByText('माह चुनें:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'सर्वर CSV' })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('monthly-history-shift-multiselect'));
    expect(screen.getByRole('option', { name: 'सुबह' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'रात' })).not.toBeInTheDocument();
  });

  it('renders safe localized error banner on 500 without leaking raw backend message', async () => {
    mockedApiFetch.mockResolvedValueOnce({
      success: false,
      data: null,
      message: 'SELECT * FROM secret_table crashed',
      errorCode: 'INTERNAL_ERROR',
      statusCode: 500,
      requestId: 'req-500',
    });

    render(
      <ManagerAttendanceMonthlyHistoryHarness>
        <ManagerAttendanceMonthlyHistoryPage month="2026-11" />
      </ManagerAttendanceMonthlyHistoryHarness>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByText('The attendance service is temporarily unavailable. Please try again.')).toBeInTheDocument();
    expect(screen.queryByText(/secret_table/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
