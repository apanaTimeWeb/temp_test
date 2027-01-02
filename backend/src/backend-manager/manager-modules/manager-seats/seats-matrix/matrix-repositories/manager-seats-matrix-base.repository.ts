// RESPONSIBILITY: Read queries and transactional seat allocation repository base for seats-matrix (<= 200L).
// FLOW: ManagerSeatsMatrixRepository -> ManagerSeatsMatrixRepositoryBase -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  MANAGER_SEATS_MATRIX_EVENTS,
  MANAGER_SEATS_MATRIX_MAX_REASON_LEN,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixForbiddenException,
  ManagerSeatsMatrixNotFoundException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import { ManagerSeatsMatrixMapper } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-mappers/manager-seats-matrix.mapper.js';
import {
  recordSeatMatrixAuditAndOutbox,
  resolveTenantBusinessDate,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-audit.helper.js';
import {
  assertMemberEligibleForSeatAllocationTx,
  buildSqlQuery1,
  buildSqlQuery2,
  computeRemainingPlanDays,
  resolveBranchShiftForAllocation,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base-sql.helper.js';
import {
  assertBranchBelongsToLibrary,
  sanitizeMatText,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerSeatMatrixItemDomain,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type { AllocateManagerSeatDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import type {
  AllocationRow,
  ManagerSeatsMatrixActorContext,
  SeatMatrixRow,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

/** [Scope: TENANT_DB] Base read and allocation repository for manager seats matrix. */
export abstract class ManagerSeatsMatrixRepositoryBase {
  async getSeatMatrix(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; shiftId?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerSeatMatrixItemDomain[]; total: number; page: number; limit: number }> {
    if (filters.branchId) await assertBranchBelongsToLibrary(manager, libraryId, filters.branchId);
    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    const params: unknown[] = [libraryId];
    let where = `s.library_id = $1::uuid AND s.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND s.branch_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(500, Math.max(1, Number(filters.limit ?? 100)));
    const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_seats s WHERE ${where}`, params)) as Array<{ total: number }>;
    const dateIdx = params.length + 1;
    const rows = (await manager.query(buildSqlQuery1(where, dateIdx, dateIdx + 1, dateIdx + 2), [...params, businessDate, limit, (page - 1) * limit])) as SeatMatrixRow[];
    const shiftNameMap = await this.loadShiftNameMap(manager, libraryId, filters.branchId);
    const grouped = this.groupSeatMatrixRows(rows, shiftNameMap);
    const requestedShiftId = filters.shiftId?.trim().toLowerCase();
    const targetShiftName = requestedShiftId ? shiftNameMap.get(requestedShiftId)?.toLowerCase() : undefined;
    const mapped = grouped.map((item) => {
      // Shift-wise occupancy: when viewing a specific shift, seats occupied only in a DIFFERENT non-Full-Day shift are FREE.
      if (requestedShiftId && (item.status === 'occupied' || item.status === 'expiring')) {
        const entries = Object.entries(item.shiftAllocations ?? {});
        const match = entries.find(([k]) => {
          const lk = k.trim().toLowerCase();
          return (targetShiftName && lk === targetShiftName) || /\bfull[\s_-]*day\b/i.test(lk);
        });
        if (match) {
          const a = match[1];
          return { ...item, status: a.status ?? item.status, student: a.student, studentName: a.student, smartId: a.smartId, studentGender: a.studentGender, expiry: a.expiry, shift: match[0] };
        }
        return { ...item, status: 'free' as const, student: undefined, studentName: undefined, smartId: undefined, studentGender: undefined, shift: undefined, expiry: undefined };
      }
      return item;
    });
    return { items: mapped, total: countRows[0]?.total ?? 0, page, limit };
  }

  protected async loadShiftNameMap(manager: EntityManager, libraryId: string, branchId?: string): Promise<Map<string, string>> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name FROM public.admin_shifts WHERE library_id = $1::uuid AND deleted_at IS NULL${branchId ? ' AND branch_id = $2::uuid' : ''}`,
      branchId ? [libraryId, branchId] : [libraryId],
    )) as Array<{ id: string; name: string }>;
    const map = new Map<string, string>();
    for (const r of rows) if (r.id && r.name) map.set(r.id.toLowerCase(), r.name);
    return map;
  }

  protected groupSeatMatrixRows(rows: SeatMatrixRow[], shiftNameMap: Map<string, string>): ManagerSeatMatrixItemDomain[] {
    const bySeat = new Map<string, ManagerSeatMatrixItemDomain>();
    for (const row of rows) {
      const base = ManagerSeatsMatrixMapper.toSeatMatrixItem(row);
      const existing = bySeat.get(row.uuid);
      const allocs: Record<string, NonNullable<ManagerSeatMatrixItemDomain['shiftAllocations']>[string]> = existing?.shiftAllocations ? { ...existing.shiftAllocations } : {};
      if (row.student_name) {
        const entry = {
          student: row.student_name, studentName: row.student_name,
          ...(row.smart_id ? { smartId: row.smart_id } : {}),
          ...(base.studentGender ? { studentGender: base.studentGender } : {}),
          ...(row.expiry_date ? { expiry: row.expiry_date } : {}),
          status: base.status,
        };
        const shiftKeys: string[] = [];
        if (row.shift_name?.trim()) shiftKeys.push(row.shift_name.trim());
        const extraRaw = row.additional_shift_ids;
        const extraList = Array.isArray(extraRaw) ? extraRaw : typeof extraRaw === 'string' && extraRaw.startsWith('[') ? (() => { try { return JSON.parse(extraRaw) as string[]; } catch { return []; } })() : [];
        for (const sid of extraList) {
          const nm = shiftNameMap.get(String(sid ?? '').trim().toLowerCase());
          if (nm && !shiftKeys.includes(nm)) shiftKeys.push(nm);
        }
        if (shiftKeys.length === 0) shiftKeys.push('Assigned');
        for (const sk of shiftKeys) allocs[sk] = entry;
      }
      if (!existing) {
        bySeat.set(row.uuid, { ...base, ...(Object.keys(allocs).length > 0 ? { shiftAllocations: allocs } : {}) });
      } else {
        const mergedStatus = existing.status === 'expiring' || base.status === 'expiring' ? 'expiring' : existing.status === 'occupied' || base.status === 'occupied' ? 'occupied' : existing.status;
        bySeat.set(row.uuid, {
          ...existing,
          status: mergedStatus,
          shift: Object.keys(allocs).length > 1 ? Object.keys(allocs).join(' + ') : existing.shift ?? base.shift,
          ...(Object.keys(allocs).length > 0 ? { shiftAllocations: allocs } : {}),
        });
      }
    }
    return Array.from(bySeat.values());
  }

  protected async getSeatMatrixItemById(manager: EntityManager, libraryId: string, seatId: string, businessDate: string): Promise<ManagerSeatMatrixItemDomain> {
    const rows = (await manager.query(buildSqlQuery1(`s.library_id = $1::uuid AND s.id = $2::uuid AND s.deleted_at IS NULL`, 3), [libraryId, seatId, businessDate])) as SeatMatrixRow[];
    if (!rows[0]) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    const shiftNameMap = await this.loadShiftNameMap(manager, libraryId);
    return this.groupSeatMatrixRows(rows, shiftNameMap)[0];
  }

  async listAllocations(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerSeatsAllocationRowDomain[]; total: number; page: number; limit: number }> {
    if (filters.branchId) await assertBranchBelongsToLibrary(manager, libraryId, filters.branchId);
    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.seat_id IS NOT NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 25)));
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_members m
         JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;
    const dateIdx = params.length + 1;
    const rows = (await manager.query(buildSqlQuery2(where, dateIdx, dateIdx + 1, dateIdx + 2), [...params, businessDate, limit, (page - 1) * limit])) as AllocationRow[];
    return { items: rows.map((row) => ManagerSeatsMatrixMapper.toAllocationRow(row)), total: countRows[0]?.total ?? 0, page, limit };
  }

  async allocateSeat(
    manager: EntityManager,
    libraryId: string,
    dto: AllocateManagerSeatDto,
    scopedBranchId: string | undefined,
    actor: ManagerSeatsMatrixActorContext,
  ): Promise<ManagerSeatMatrixItemDomain> {
    if (scopedBranchId) await assertBranchBelongsToLibrary(manager, libraryId, scopedBranchId);
    const memberRows = (await manager.query(
      `SELECT id, branch_id, seat_id, locker_id, shift_id, COALESCE(additional_shift_ids, ARRAY[]::uuid[])::text[] AS extra_ids, status::text AS status, phone, expiry_date::text AS expiry_date
         FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, dto.memberId],
    )) as Array<{ id: string; branch_id: string; seat_id: string | null; locker_id: string | null; shift_id: string | null; extra_ids?: string[] | null; status?: string; phone?: string | null; expiry_date?: string | null }>;
    const member = memberRows[0];
    if (!member) throw new ManagerSeatsMatrixNotFoundException('Member not found');
    if (scopedBranchId && member.branch_id !== scopedBranchId) throw new ManagerSeatsMatrixForbiddenException('Member belongs to a different branch');

    // Lock target seat and member's existing seat in deterministic lexicographical UUID order to prevent A↔B deadlocks.
    const seatIdsToLock = Array.from(new Set([dto.seatId, ...(member.seat_id ? [member.seat_id] : [])])).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const lockedSeats = new Map<string, { id: string; branch_id: string; status: string }>();
    for (const seatUuid of seatIdsToLock) {
      const rows = (await manager.query(
        `SELECT id, branch_id, status FROM public.admin_seats WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
        [libraryId, seatUuid],
      )) as Array<{ id: string; branch_id: string; status: string }>;
      if (rows[0]) lockedSeats.set(seatUuid, rows[0]);
    }
    const targetSeat = lockedSeats.get(dto.seatId);
    if (!targetSeat) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    if (scopedBranchId && targetSeat.branch_id !== scopedBranchId) throw new ManagerSeatsMatrixForbiddenException('Cross-branch seat allocation denied');
    if (targetSeat.status === 'MAINTENANCE' || targetSeat.status === 'BROKEN' || targetSeat.status === 'RESERVED') {
      throw new ManagerSeatsMatrixConflictException('Target seat is not free for allocation');
    }
    if (member.branch_id !== targetSeat.branch_id) throw new ManagerSeatsMatrixForbiddenException('Member belongs to a different branch');

    const effectiveBranchId = targetSeat.branch_id;
    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    await assertMemberEligibleForSeatAllocationTx(manager, libraryId, effectiveBranchId, member, businessDate);
    const effectiveShiftId = await resolveBranchShiftForAllocation(manager, libraryId, effectiveBranchId, dto.shiftId, member.shift_id, dto.shiftName);
    if (targetSeat.status !== 'FREE') {
      if (!effectiveShiftId) throw new ManagerSeatsMatrixConflictException('Target seat is not free for allocation');
      const toMinutes = (t?: string | null): number | null => {
        const m = String(t ?? '').trim().match(/^(\d{1,2}):(\d{2})/);
        if (!m) return null;
        const hh = Number(m[1]), mm = Number(m[2]);
        return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59 ? hh * 60 + mm : null;
      };
      const rangesOverlap = (aS: string | null | undefined, aE: string | null | undefined, bS: string | null | undefined, bE: string | null | undefined): boolean => {
        const s1 = toMinutes(aS), e1 = toMinutes(aE), s2 = toMinutes(bS), e2 = toMinutes(bE);
        if (s1 === null || e1 === null || s2 === null || e2 === null) return false;
        const segs = (s: number, e: number): Array<[number, number]> => (e > s ? [[s, e]] : [[s, 1440], [0, e]]);
        for (const [x1, x2] of segs(s1, e1)) for (const [y1, y2] of segs(s2, e2)) if (x1 < y2 && y1 < x2) return true;
        return false;
      };
      const reqShiftIds = Array.from(new Set([effectiveShiftId, ...(member.extra_ids ?? [])].filter(Boolean) as string[]));
      const reqShiftMetaRows = (await manager.query(
        `SELECT id::text AS id, name, start_time, end_time FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL`,
        [libraryId, effectiveBranchId, reqShiftIds],
      )) as Array<{ id: string; name?: string; start_time?: string | null; end_time?: string | null }>;
      const isFullDayName = (n?: string | null) => /\bfull[\s_-]*day\b/i.test(String(n ?? ''));
      const reqHasFullDay = reqShiftMetaRows.some((r) => isFullDayName(r.name));
      const reqIdSet = new Set(reqShiftIds.map((x) => x.toLowerCase()));
      const occRows = (await manager.query(
        `SELECT m.id, m.shift_id::text AS shift_id, COALESCE(m.additional_shift_ids, ARRAY[]::uuid[])::text[] AS extra_ids, sh.name AS shift_name, sh.start_time, sh.end_time
           FROM public.admin_members m
           LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.seat_id = $3::uuid
            AND m.id <> $4::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum`,
        [libraryId, effectiveBranchId, dto.seatId, member.id],
      )) as Array<{ id: string; shift_id: string | null; extra_ids: string[] | null; shift_name: string | null; start_time?: string | null; end_time?: string | null }>;
      const allOccShiftIds = Array.from(
        new Set(occRows.flatMap((occ) => [occ.shift_id, ...(occ.extra_ids ?? [])]).filter(Boolean) as string[]),
      );
      const occShiftMetaRows = allOccShiftIds.length > 0
        ? ((await manager.query(
            `SELECT id::text AS id, name, start_time, end_time FROM public.admin_shifts
              WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL`,
            [libraryId, effectiveBranchId, allOccShiftIds],
          )) as Array<{ id: string; name?: string | null; start_time?: string | null; end_time?: string | null }>)
        : [];
      const occShiftMap = new Map(occShiftMetaRows.map((s) => [s.id.toLowerCase(), s]));
      for (const occ of occRows) {
        const occIds = new Set([occ.shift_id, ...(occ.extra_ids ?? [])].filter(Boolean).map((x) => String(x).toLowerCase()));
        if (reqHasFullDay || Array.from(reqIdSet).some((rid) => occIds.has(rid))) {
          throw new ManagerSeatsMatrixConflictException('Target seat is already occupied for the chosen shift');
        }
        for (const occShiftId of occIds) {
          const meta = occShiftMap.get(occShiftId);
          const occName = meta?.name ?? (occShiftId === occ.shift_id?.toLowerCase() ? occ.shift_name : null);
          const occStart = meta?.start_time ?? (occShiftId === occ.shift_id?.toLowerCase() ? occ.start_time : null);
          const occEnd = meta?.end_time ?? (occShiftId === occ.shift_id?.toLowerCase() ? occ.end_time : null);
          if (isFullDayName(occName) || reqShiftMetaRows.some((rs) => rangesOverlap(rs.start_time, rs.end_time, occStart, occEnd))) {
            throw new ManagerSeatsMatrixConflictException('Target seat is already occupied for the chosen shift');
          }
        }
      }
    }
    // OPS-09: Never silently overwrite a member's existing shift_id during seat allocation.
    if (member.shift_id && effectiveShiftId && effectiveShiftId !== member.shift_id) {
      throw new ManagerSeatsMatrixConflictException('Selected shift does not match the member active shift; use shift migration instead.');
    }
    const reason = sanitizeMatText(dto.reason, MANAGER_SEATS_MATRIX_MAX_REASON_LEN) ?? 'Seat Change';
    if (member.seat_id && member.seat_id !== dto.seatId) {
      await manager.query(
        `UPDATE public.admin_seats s SET status = 'FREE'::public.admin_seats_status_enum, shift_id = NULL, revision = s.revision + 1, updated_at = NOW()
          WHERE s.library_id = $1::uuid AND s.branch_id = $2::uuid AND s.id = $3::uuid AND s.deleted_at IS NULL
            AND NOT EXISTS (SELECT 1 FROM public.admin_members o WHERE o.library_id = $1::uuid AND o.branch_id = $2::uuid AND o.seat_id = $3::uuid AND o.id <> $4::uuid AND o.status::text = 'ACTIVE' AND o.deleted_at IS NULL)`,
        [libraryId, effectiveBranchId, member.seat_id, member.id],
      );
    }
    await manager.query(
      `UPDATE public.manager_seat_allocation_history
          SET status = 'COMPLETED'::public.manager_seat_allocation_history_status_enum,
              occupied_till = CASE WHEN $4::date >= occupied_from THEN $4::date ELSE NULL END,
              duration_days = CASE WHEN $4::date >= occupied_from THEN GREATEST(0, ($4::date - occupied_from)) ELSE 0 END,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND (member_id = $3::uuid OR (seat_id = $5::uuid AND $6::uuid IS NOT NULL AND shift_id = $6::uuid))
          AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
      [libraryId, effectiveBranchId, member.id, businessDate, dto.seatId, effectiveShiftId],
    );
    await manager.query(`UPDATE public.admin_seats SET status = 'OCCUPIED'::public.admin_seats_status_enum, shift_id = COALESCE($4::uuid, shift_id), revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, effectiveBranchId, dto.seatId, effectiveShiftId]);
    await manager.query(`UPDATE public.admin_members SET seat_id = $4::uuid, shift_id = COALESCE(shift_id, $5::uuid), revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`, [libraryId, effectiveBranchId, dto.memberId, dto.seatId, effectiveShiftId]);
    const histDays = dto.durationDays ?? computeRemainingPlanDays(member.expiry_date, businessDate);
    await manager.query(
      `INSERT INTO public.manager_seat_allocation_history (id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, $10, 'ACTIVE'::public.manager_seat_allocation_history_status_enum)`,
      [randomUUID(), libraryId, effectiveBranchId, dto.seatId, dto.memberId, effectiveShiftId, member.locker_id, businessDate, histDays, reason],
    );
    await recordSeatMatrixAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SEAT_ALLOCATED', resourceId: dto.seatId, detail: `Seat allocated to member ${dto.memberId}`,
      oldValue: { status: targetSeat.status, previousSeatId: member.seat_id }, newValue: { status: 'OCCUPIED', memberId: dto.memberId, branchId: effectiveBranchId, shiftId: effectiveShiftId },
      outboxEvents: [
        { eventType: MANAGER_SEATS_MATRIX_EVENTS.SEAT_ALLOCATED, aggregateId: dto.seatId, payload: { seatId: dto.seatId, memberId: dto.memberId, branchId: effectiveBranchId, shiftId: effectiveShiftId } },
        { eventType: MANAGER_SEATS_MATRIX_EVENTS.MEMBER_UPDATED, aggregateId: dto.memberId, payload: { memberId: dto.memberId, seatId: dto.seatId, branchId: effectiveBranchId } },
      ],
    });
    return this.getSeatMatrixItemById(manager, libraryId, dto.seatId, businessDate);
  }
}
