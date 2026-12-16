// RESPONSIBILITY: Parameterized SQL repository for manager QR attendance check-in/out.
// FLOW: ManagerAttendanceQrScannerRepository -> ManagerAttendanceQrScannerRepositoryBase -> PostgreSQL (manager_member_attendances, admin_members, admin_shifts, admin_seats)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerAttendanceQrScannerConflictException,
  ManagerAttendanceQrScannerNotFoundException,
  ManagerAttendanceQrScannerValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';
import type { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';

interface ScanRow {
  id: string;
  member_id: string;
  member_code: string;
  student_name: string;
  shift_name: string | null;
  shift_start_time: string | null;
  shift_end_time: string | null;
  seat_code: string | null;
  attendance_date: string;
  status: string;
  in_time: string | null;
  out_time: string | null;
}

/**
 * [Scope: TENANT_DB] manager-attendance-qr-scanner-base.repository implementation.
 */
export abstract class ManagerAttendanceQrScannerRepositoryBase {
  async listRecentScans(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ManagerQrScanResultDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `a.library_id = $1::uuid AND a.attendance_date = CURRENT_DATE AND a.deleted_at IS NULL AND a.check_in_method::text = 'QR_SCANNER'`;
    if (branchId) {
      params.push(branchId);
      where += ` AND a.branch_id = $${params.length}::uuid`;
    }

    const page = Math.max(1, pagination?.page ?? 1);
    const limit = Math.min(100, Math.max(1, pagination?.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        a.id, a.member_id, m.member_code, m.name AS student_name,
        sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time,
        s.seat_code, a.attendance_date::text,
        a.status, a.in_time, a.out_time
       FROM public.manager_member_attendances a
       JOIN public.admin_members m ON m.id = a.member_id AND m.library_id = a.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = a.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = a.library_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY a.updated_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ScanRow[];

    return rows.map((r) => ({
      id: r.id,
      memberId: r.member_id,
      smartId: r.member_code,
      studentName: r.student_name,
      shift: r.shift_name ?? 'Full Day',
      shiftWindow:
        r.shift_start_time && r.shift_end_time ? `${r.shift_start_time} - ${r.shift_end_time}` : null,
      seat: r.seat_code ?? 'Unassigned',
      attendanceDate: r.attendance_date,
      action: r.status === 'CHECKED_OUT' ? 'CHECK_OUT' : 'CHECK_IN',
      status: r.status,
      inTime: r.in_time,
      outTime: r.out_time,
    }));
  }
}
