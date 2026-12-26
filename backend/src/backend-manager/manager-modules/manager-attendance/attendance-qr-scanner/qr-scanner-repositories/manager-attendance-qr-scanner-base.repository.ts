// RESPONSIBILITY: Base read/clock SQL repository for manager QR attendance scanner (Rules 0G, 29, 71, 95).
// FLOW: ManagerAttendanceQrScannerRepository -> ManagerAttendanceQrScannerRepositoryBase -> PostgreSQL

import { MANAGER_QR_SCANNER_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import { ManagerAttendanceQrScannerMapper } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerQrRecentListResult,
  ManagerQrScanDbRow,
  ManagerQrScannerClock,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

/**
 * [Scope: TENANT_DB] Tenant clock resolution and branch-scoped recent QR scan queries.
 */
export abstract class ManagerAttendanceQrScannerRepositoryBase {
  /**
   * Resolves current YYYY-MM-DD date, HH:mm time, and minutes-since-midnight in tenant IANA timezone.
   */
  async resolveTenantBusinessClock(manager: EntityManager, libraryId: string): Promise<ManagerQrScannerClock> {
    const rows = (await manager.query(
      `SELECT
         (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $2::text))::date::text AS "businessDate",
         TO_CHAR(NOW() AT TIME ZONE COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $2::text), 'HH24:MI') AS "businessTime"`,
      [libraryId, MANAGER_QR_SCANNER_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string; businessTime?: string }>;
    const now = new Date();
    const tzTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: MANAGER_QR_SCANNER_DEFAULT_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .format(now)
      .replace(/^24:/, '00:');
    const businessDate = rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_QR_SCANNER_DEFAULT_TIMEZONE }).format(now);
    const businessTime = rows[0]?.businessTime ?? tzTime;
    const [hh, mm] = businessTime.split(':').map(Number);
    const businessMinutes = Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : 0;
    return { businessDate, businessTime, businessMinutes };
  }

  /**
   * Lists paginated recent QR scans for today's tenant business date strictly scoped by libraryId and optional/forced branchId.
   */
  async listRecentScans(
    manager: EntityManager,
    libraryId: string,
    businessDate: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ManagerQrRecentListResult> {
    const params: unknown[] = [libraryId, businessDate];
    let where = `a.library_id = $1::uuid AND a.attendance_date = $2::date AND a.deleted_at IS NULL AND a.check_in_method::text = 'QR_SCANNER'`;
    if (branchId) {
      params.push(branchId);
      where += ` AND a.branch_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, Number(pagination?.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(pagination?.limit ?? 100)));
    const offset = (page - 1) * limit;

    const fromClause = `
      FROM public.manager_member_attendances a
      JOIN public.admin_members m
        ON m.id = a.member_id AND m.library_id = a.library_id AND m.branch_id = a.branch_id AND m.deleted_at IS NULL
      LEFT JOIN public.admin_shifts sh
        ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = a.library_id AND sh.branch_id = a.branch_id AND sh.deleted_at IS NULL
      LEFT JOIN public.admin_seats s
        ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = a.library_id AND s.branch_id = a.branch_id AND s.deleted_at IS NULL`;

    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total ${fromClause} WHERE ${where}`, params) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT a.id::text AS id, a.member_id::text AS member_id, m.member_code, m.name AS student_name,
                sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time,
                s.seat_code, a.attendance_date::text AS attendance_date,
                a.status::text AS status, a.in_time, a.out_time
           ${fromClause}
          WHERE ${where}
          ORDER BY a.updated_at DESC, a.id DESC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerQrScanDbRow[]>,
    ]);

    return {
      items: rows.map((row) => ManagerAttendanceQrScannerMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }
}
