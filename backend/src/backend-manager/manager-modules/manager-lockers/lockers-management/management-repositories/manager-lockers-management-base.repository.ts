// RESPONSIBILITY: Parameterized SQL repository for manager lockers management (allotment, release, lost-key reporting).
// FLOW: ManagerLockersManagementRepository -> ManagerLockersManagementRepositoryBase -> PostgreSQL (admin_lockers, admin_members, admin_seats)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerLockersManagementConflictException,
  ManagerLockersManagementNotFoundException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerLockerCellStatus,
  ManagerLockerItemDomain,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  AllotManagerLockerDto,
  CreateManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';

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

/**
 * [Scope: TENANT_DB] manager-lockers-management-base.repository implementation.
 */
export abstract class ManagerLockersManagementRepositoryBase {
  protected mapStatus(raw: string): ManagerLockerCellStatus {
    const norm = raw.toUpperCase();
    if (norm === 'MAINTENANCE') return 'maintenance';
    if (norm === 'OCCUPIED' || norm === 'ALLOTTED') return 'occupied';
    return 'free';
  }


  protected mapRow(row: LockerRow): ManagerLockerItemDomain {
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
    libraryId: string,
    query: ManagerLockersListQueryDto,
  ): Promise<{ items: ManagerLockerItemDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `l.library_id = $1::uuid AND l.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND l.status = $${params.length}`;
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_lockers l
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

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
       LEFT JOIN public.admin_members m ON m.id = l.allotted_member_id AND m.library_id = l.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = l.library_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY l.locker_code ASC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as LockerRow[];

    return { items: rows.map((r) => this.mapRow(r)), total: countRows[0]?.total ?? 0, page, limit };
  }

  protected async getById(
    manager: EntityManager,
    libraryId: string,
    lockerId: string,
  ): Promise<ManagerLockerItemDomain> {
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
       LEFT JOIN public.admin_members m ON m.id = l.allotted_member_id AND m.library_id = l.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = l.library_id AND s.deleted_at IS NULL
      WHERE l.library_id = $1::uuid AND l.id = $2::uuid AND l.deleted_at IS NULL
      LIMIT 1`,
      [libraryId, lockerId],
    )) as LockerRow[];

    if (!rows[0]) throw new ManagerLockersManagementNotFoundException('Locker not found');
    return this.mapRow(rows[0]);
  }


  async allotLocker(
    manager: EntityManager,
    libraryId: string,
    lockerId: string,
    dto: AllotManagerLockerDto,
  ): Promise<ManagerLockerItemDomain> {
    const lockerRows = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_lockers
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, lockerId],
    )) as Array<{ id: string; branch_id: string; status: string }>;

    const locker = lockerRows[0];
    if (!locker) throw new ManagerLockersManagementNotFoundException('Locker not found');
    if (locker.status !== 'FREE') {
      throw new ManagerLockersManagementConflictException('Locker is already allotted or under maintenance');
    }

    const memberRows = (await manager.query(
      `SELECT id, branch_id, locker_id FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, locker.branch_id, dto.memberId],
    )) as Array<{ id: string; branch_id: string; locker_id: string | null }>;

    if (!memberRows[0]) {
      throw new ManagerLockersManagementNotFoundException('Member not found in locker branch');
    }
    if (memberRows[0].locker_id) {
      throw new ManagerLockersManagementConflictException('Member already has an allotted locker');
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
              key_number = COALESCE($8, key_number),
              lost_key_reported = false,
              lost_key_fine_minor = 0,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [
        libraryId,
        lockerId,
        dto.memberId,
        dto.allottedByStaffId ?? null,
        dto.allottedByManager?.trim() ?? 'Manager',
        today,
        dto.expiryDate ? dto.expiryDate.slice(0, 10) : null,
        dto.keyNumber?.trim() || null,
      ],
    );

    await manager.query(
      `UPDATE public.admin_members SET locker_id = $3::uuid, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.memberId, lockerId],
    );

    return this.getById(manager, libraryId, lockerId);
  }

  async createLocker(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerLockerDto,
  ): Promise<ManagerLockerItemDomain> {
    let branchId = dto.branchId?.trim() || null;
    if (!branchId) {
      const settingsRows = (await manager.query(
        `SELECT branch_id FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ branch_id: string }>;
      branchId = settingsRows[0]?.branch_id ?? null;
    }
    if (!branchId) {
      const branchRows = (await manager.query(
        `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ id: string }>;
      branchId = branchRows[0]?.id ?? null;
    }
    if (!branchId) {
      throw new ManagerLockersManagementNotFoundException('No active branch found for locker creation');
    }

    const normalizedCode = dto.lockerCode.trim().toUpperCase();
    const existing = (await manager.query(
      `SELECT id FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND UPPER(locker_code) = $3 AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, branchId, normalizedCode],
    )) as Array<{ id: string }>;
    if (existing[0]) {
      throw new ManagerLockersManagementConflictException(`Locker ${normalizedCode} already exists`);
    }

    const lockerId = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_lockers (
        id, library_id, branch_id, locker_code, status, key_number
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6)`,
      [
        lockerId,
        libraryId,
        branchId,
        normalizedCode,
        dto.status ?? 'FREE',
        dto.keyNumber?.trim() || `KEY-${normalizedCode}`,
      ],
    );

    return this.getById(manager, libraryId, lockerId);
  }

  async listMemberOptions(manager: EntityManager, libraryId: string, branchId?: string) {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    return (await manager.query(
      `SELECT m.id, m.member_code AS "smartId", m.name, COALESCE(m.department, 'General') AS exam, COALESCE(sh.name, 'Active Plan') AS plan, m.locker_id AS "lockerId"
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE' AND m.locker_id IS NULL${branchClause}
        ORDER BY m.name ASC LIMIT 200`,
      params,
    )) as Array<{ id: string; smartId: string; name: string; exam: string; plan: string; lockerId: string | null }>;
  }
}
