// RESPONSIBILITY: Parameterized SQL repository for manager lockers management (allotment, release, lost-key reporting).
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type {
  ManagerLockerCellStatus,
  ManagerLockerItemDomain,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  AllotManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';
import {
  ManagerLockersManagementConflictException,
  ManagerLockersManagementNotFoundException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';

interface LockerRow {
  uuid: string;
  locker_code: string;
  status: string;
  student_name: string | null;
  smart_id: string | null;
  seat_number: string | null;
  key_number: string | null;
  allotted_date: string | null;
  expiry_date: string | null;
  lost_key_reported: boolean;
  lost_key_fine_minor: string;
}

@Injectable()
export class ManagerLockersManagementRepository {
  private mapStatus(raw: string): ManagerLockerCellStatus {
    const norm = raw.toUpperCase();
    if (norm === 'MAINTENANCE') return 'maintenance';
    if (norm === 'OCCUPIED' || norm === 'ALLOTTED') return 'occupied';
    return 'free';
  }

  private mapRow(row: LockerRow): ManagerLockerItemDomain {
    return {
      uuid: row.uuid,
      id: row.locker_code,
      status: this.mapStatus(row.status),
      ...(row.student_name ? { student: row.student_name } : {}),
      ...(row.smart_id ? { smartId: row.smart_id } : {}),
      ...(row.seat_number ? { location: row.seat_number } : {}),
      ...(row.key_number ? { keyNumber: row.key_number } : {}),
      ...(row.allotted_date ? { allottedDate: row.allotted_date } : {}),
      ...(row.expiry_date ? { expiryDate: row.expiry_date } : {}),
      lostKeyReported: Boolean(row.lost_key_reported),
      lostKeyFineMinor: Number(row.lost_key_fine_minor ?? 0),
    };
  }

  async listLockers(
    manager: EntityManager,
    gymId: string,
    query: ManagerLockersListQueryDto,
  ): Promise<ManagerLockerItemDomain[]> {
    const params: unknown[] = [gymId];
    let where = `l.gym_id = $1::uuid AND l.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND l.status = $${params.length}`;
    }

    const rows = (await manager.query(
      `SELECT
        l.id AS uuid,
        l.locker_code,
        l.status,
        m.name AS student_name,
        m.member_code AS smart_id,
        COALESCE(s.seat_code, l.seat_number) AS seat_number,
        l.key_number,
        l.allotted_date::text,
        l.expiry_date::text,
        l.lost_key_reported,
        COALESCE(l.lost_key_fine_minor, 0)::text AS lost_key_fine_minor
       FROM public.admin_lockers l
       LEFT JOIN public.admin_members m ON m.id = l.allotted_member_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY l.locker_code ASC`,
      params,
    )) as LockerRow[];

    return rows.map((r) => this.mapRow(r));
  }

  async allotLocker(
    manager: EntityManager,
    gymId: string,
    lockerId: string,
    dto: AllotManagerLockerDto,
  ): Promise<ManagerLockerItemDomain> {
    const lockerRows = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_lockers
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, lockerId],
    )) as Array<{ id: string; branch_id: string; status: string }>;

    const locker = lockerRows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');
    if (locker.status !== 'AVAILABLE') {
      throw new ManagerLockersManagementConflictException('Locker is already allotted or under maintenance');
    }

    const memberRows = (await manager.query(
      `SELECT id, branch_id FROM public.admin_members
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, locker.branch_id, dto.memberId],
    )) as Array<{ id: string; branch_id: string }>;

    if (!memberRows[0]) {
      throw new ManagerLockersManagementNotFoundException('Member not found in locker branch');
    }

    const today = new Date().toISOString().slice(0, 10);
    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'OCCUPIED',
              allotted_member_id = $3::uuid,
              allotted_by_staff_id = $4::uuid,
              allotted_by_manager = $5,
              allotted_date = $6::date,
              expiry_date = $7::date,
              updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [
        gymId,
        lockerId,
        dto.memberId,
        dto.allottedByStaffId ?? null,
        dto.allottedByManager?.trim() ?? 'Manager',
        today,
        dto.expiryDate ? dto.expiryDate.slice(0, 10) : null,
      ],
    );

    await manager.query(
      `UPDATE public.admin_members SET locker_id = $3::uuid, updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, dto.memberId, lockerId],
    );

    const list = await this.listLockers(manager, gymId, { branchId: locker.branch_id });
    const updated = list.find((l) => l.uuid === lockerId);
    if (!updated) throw new ManagerLockersManagementNotFoundException('Locker not found');
    return updated;
  }

  async releaseLocker(
    manager: EntityManager,
    gymId: string,
    lockerId: string,
  ): Promise<ManagerLockerItemDomain> {
    const lockerRows = (await manager.query(
      `SELECT id, branch_id, allotted_member_id FROM public.admin_lockers
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, lockerId],
    )) as Array<{ id: string; branch_id: string; allotted_member_id: string | null }>;

    const locker = lockerRows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');

    await manager.query(
      `UPDATE public.admin_lockers
          SET status = 'AVAILABLE',
              allotted_member_id = NULL,
              allotted_date = NULL,
              expiry_date = NULL,
              updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, lockerId],
    );

    if (locker.allotted_member_id) {
      await manager.query(
        `UPDATE public.admin_members SET locker_id = NULL, updated_at = NOW()
          WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [gymId, locker.allotted_member_id],
      );
    }

    const list = await this.listLockers(manager, gymId, { branchId: locker.branch_id });
    const updated = list.find((l) => l.uuid === lockerId);
    if (!updated) throw new ManagerLockersManagementNotFoundException('Locker not found');
    return updated;
  }

  async reportLostKey(
    manager: EntityManager,
    gymId: string,
    lockerId: string,
    dto: ReportLostLockerKeyDto,
  ): Promise<ManagerLockerItemDomain> {
    const lockerRows = (await manager.query(
      `SELECT id, branch_id, allotted_member_id FROM public.admin_lockers
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, lockerId],
    )) as Array<{ id: string; branch_id: string; allotted_member_id: string | null }>;

    const locker = lockerRows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');

    await manager.query(
      `UPDATE public.admin_lockers
          SET lost_key_reported = true,
              lost_key_fine_minor = $3::bigint,
              updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, lockerId, dto.fineMinor],
    );

    if (locker.allotted_member_id && dto.fineMinor > 0) {
      const today = new Date().toISOString().slice(0, 10);
      await manager.query(
        `INSERT INTO public.manager_fines (
          id, gym_id, branch_id, member_id, fine_type, amount_minor, waived_minor, currency, days_overdue, due_date, status
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'LOST_KEY', $5::bigint, 0, 'INR', 0, $6::date, 'UNPAID')`,
        [randomUUID(), gymId, locker.branch_id, locker.allotted_member_id, dto.fineMinor, today],
      );
    }

    const list = await this.listLockers(manager, gymId, { branchId: locker.branch_id });
    const updated = list.find((l) => l.uuid === lockerId);
    if (!updated) throw new ManagerLockersManagementNotFoundException('Locker not found');
    return updated;
  }
}
