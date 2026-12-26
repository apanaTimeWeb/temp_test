'use client';

import type { AdminMemberAttendanceLog } from '@/app/frontend_admin/admin_members/members_directory/api/admin_members_directory_ledger.api';
import { displayValue } from '@/lib/display_value';
import { Clock } from 'lucide-react';

interface AdminMembersDirectoryDetailAttendanceTabProps {
  consecutiveAbsent: number;
  attendances: AdminMemberAttendanceLog[];
}

function getStatusBadgeClass(status: string): string {
  const s = status.toUpperCase();
  if (s === 'PRESENT') return 'border-success bg-success-bg text-success-text';
  if (s === 'LATE' || s === 'EXCUSED') return 'border-warning bg-warning-bg text-warning-text';
  return 'border-danger bg-danger-bg text-danger-text';
}

export function AdminMembersDirectoryDetailAttendanceTab({
  consecutiveAbsent,
  attendances,
}: AdminMembersDirectoryDetailAttendanceTabProps) {
  const presentCount = attendances.filter((a) => a.status.toUpperCase() === 'PRESENT').length;
  const lateCount = attendances.filter((a) => a.status.toUpperCase() === 'LATE').length;
  const absentCount = attendances.filter((a) => a.status.toUpperCase() === 'ABSENT').length;
  const overstayCount = attendances.filter((a) => a.isOverstay).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-text-secondary">Present</p>
          <p className="mt-1 font-mono text-lg font-bold text-success-text">{presentCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-text-secondary">Late</p>
          <p className="mt-1 font-mono text-lg font-bold text-warning-text">{lateCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-text-secondary">Absent</p>
          <p className="mt-1 font-mono text-lg font-bold text-danger-text">{absentCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-text-secondary">Overstay</p>
          <p className="mt-1 font-mono text-lg font-bold text-warning-text">{overstayCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-text-secondary">Consecutive Absent</p>
          <p className="mt-1 font-mono text-lg font-bold text-text-primary">{consecutiveAbsent}</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-text-primary">
            <Clock size={16} className="text-primary-text" aria-hidden="true" />
            Recent Attendance Logs
          </h3>
          <span className="text-xs text-text-secondary">{attendances.length} records</span>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-border bg-surface-highlight uppercase text-text-secondary whitespace-nowrap">
              <tr>
                <th className="p-3 font-semibold">Date</th>
                <th className="p-3 font-semibold">Status</th>
                <th className="p-3 font-semibold">In / Out</th>
                <th className="p-3 font-semibold">Method</th>
                <th className="p-3 font-semibold">Shift / Seat</th>
                <th className="p-3 font-semibold">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {attendances.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-text-secondary">
                    No attendance logs recorded for this member yet.
                  </td>
                </tr>
              ) : (
                attendances.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-hover motion-safe:transition-colors">
                    <td className="p-3 font-mono font-semibold text-text-primary whitespace-nowrap">
                      {displayValue(row.attendanceDate)}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${getStatusBadgeClass(row.status)}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-text-primary whitespace-nowrap">
                      {displayValue(row.inTime)} / {displayValue(row.outTime)}
                    </td>
                    <td className="p-3 text-text-secondary whitespace-nowrap">{displayValue(row.checkInMethod)}</td>
                    <td className="p-3 text-text-secondary whitespace-nowrap">
                      {displayValue(row.shiftName)} · {row.seatNumber ? `Seat ${row.seatNumber}` : '—'}
                    </td>
                    <td className="p-3 text-text-secondary">
                      {row.isOverstay
                        ? `Overstay (${row.overstayMinutes}m)`
                        : row.leaveReason
                          ? row.leaveReason
                          : row.excused
                            ? 'Excused'
                            : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
