'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, LogIn, LogOut, UserCheck } from 'lucide-react';
import { toast } from 'sonner';

import {
  fetchManagerStaffAttendance,
  fetchManagerStaffRoster,
  submitManagerStaffPunch,
  type ManagerStaffAttendanceRecord,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.api';
import { displayValue } from '@/lib/display_value';

function todayLocalIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function ManagerAttendanceStaffPage() {
  const [date, setDate] = useState(todayLocalIso);
  const queryClient = useQueryClient();

  const rosterQuery = useQuery({
    queryKey: ['manager', 'attendance', 'staff', 'roster'],
    queryFn: fetchManagerStaffRoster,
  });

  const attendanceQuery = useQuery({
    queryKey: ['manager', 'attendance', 'staff', 'list', date],
    queryFn: () => fetchManagerStaffAttendance(date),
  });

  const punchMutation = useMutation({
    mutationFn: submitManagerStaffPunch,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['manager', 'attendance', 'staff', 'list', date] });
      toast.success('Staff attendance updated', { id: 'mgr-staff-att-saved' });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Unable to save attendance', { id: 'mgr-staff-att-err' });
    },
  });

  const byStaffId = useMemo(() => {
    const map = new Map<string, ManagerStaffAttendanceRecord>();
    for (const row of attendanceQuery.data ?? []) map.set(row.staffId, row);
    return map;
  }, [attendanceQuery.data]);

  const roster = rosterQuery.data ?? [];
  const presentCount = (attendanceQuery.data ?? []).filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
  const absentCount = (attendanceQuery.data ?? []).filter((r) => r.status === 'ABSENT').length;

  return (
    <section className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary">
            <CalendarCheck size={22} className="text-primary-text" aria-hidden="true" />
            Staff Attendance
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Punch branch staff in/out and mark daily attendance.
          </p>
        </div>
        <div>
          <label htmlFor="mgr-staff-att-date" className="block text-xs font-medium text-text-secondary">Date</label>
          <input
            id="mgr-staff-att-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 min-h-11 rounded-md border border-border-input bg-input px-3 py-2 text-sm text-text-primary"
          />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-text-secondary">Active Branch Staff</p>
          <p className="mt-1 font-mono text-2xl font-bold text-text-primary">{roster.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-text-secondary">Present / Late</p>
          <p className="mt-1 font-mono text-2xl font-bold text-success-text">{presentCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-text-secondary">Absent</p>
          <p className="mt-1 font-mono text-2xl font-bold text-danger-text">{absentCount}</p>
        </div>
      </div>

      {rosterQuery.isError || attendanceQuery.isError ? (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text">
          Unable to load branch staff attendance right now.
        </div>
      ) : rosterQuery.isPending || attendanceQuery.isPending ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-text-secondary">
          Loading branch staff roster…
        </div>
      ) : roster.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-text-secondary">
          No active staff members are assigned to your branch yet.
        </div>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary whitespace-nowrap">
              <tr>
                <th className="p-3 font-semibold">Staff</th>
                <th className="p-3 font-semibold">Role</th>
                <th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold">Check In / Out</th>
                <th className="p-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {roster.map((staff) => {
                const rec = byStaffId.get(staff.id);
                return (
                  <tr key={staff.id} className="hover:bg-surface-hover">
                    <td className="p-3 font-semibold text-text-primary">
                      {staff.name}
                      <span className="ml-2 font-mono text-xs text-text-secondary">{displayValue(staff.staffCode)}</span>
                    </td>
                    <td className="p-3 text-text-secondary">{displayValue(staff.roleLabel)}</td>
                    <td className="p-3 font-semibold text-text-primary">{rec ? rec.status : '—'}</td>
                    <td className="p-3 font-mono text-xs text-text-secondary">
                      {rec?.checkInAt ? rec.checkInAt.slice(11, 16) : '—'} / {rec?.checkOutAt ? rec.checkOutAt.slice(11, 16) : '—'}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={punchMutation.isPending}
                          onClick={() => punchMutation.mutate({ staffId: staff.id, attendanceDate: date, action: 'CHECK_IN', status: 'PRESENT' })}
                          className="inline-flex min-h-11 items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                        >
                          <LogIn size={14} aria-hidden="true" /> Punch In
                        </button>
                        <button
                          type="button"
                          disabled={punchMutation.isPending}
                          onClick={() => punchMutation.mutate({ staffId: staff.id, attendanceDate: date, action: 'CHECK_OUT' })}
                          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-3 text-xs font-semibold text-primary-text hover:bg-surface-hover disabled:opacity-50"
                        >
                          <LogOut size={14} aria-hidden="true" /> Punch Out
                        </button>
                        <button
                          type="button"
                          disabled={punchMutation.isPending}
                          onClick={() => punchMutation.mutate({ staffId: staff.id, attendanceDate: date, action: 'MARK', status: 'ABSENT' })}
                          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text disabled:opacity-50"
                        >
                          <UserCheck size={14} aria-hidden="true" /> Mark Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
