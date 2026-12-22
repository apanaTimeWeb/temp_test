// RESPONSIBILITY: Transactional seat release, create, update, swap, and candidate query repository.
// FLOW: ManagerSeatsMatrixService -> ManagerSeatsMatrixRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_SEATS_MATRIX_EVENTS,
  MANAGER_SEATS_MATRIX_MAX_CANDIDATES,
  MANAGER_SEATS_MATRIX_MAX_REASON_LEN,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixForbiddenException,
  ManagerSeatsMatrixNotFoundException,
  ManagerSeatsMatrixValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';
import {
  recordSeatMatrixAuditAndOutbox,
  resolveTenantBusinessDate,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-audit.helper.js';
import { ManagerSeatsMatrixRepositoryBase } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base.repository.js';
import { executeSeatSwapTx } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-swap.helper.js';
import {
  assertBranchBelongsToLibrary,
  sanitizeMatText,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatMatrixItemDomain } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type {
  CreateManagerMatrixSeatDto,
  SwapManagerMatrixSeatsDto,
  UpdateManagerMatrixSeatDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import type {
  ManagerSeatsMatrixActorContext,
  ManagerSeatsMatrixOutboxEventItem,
  SeatMatrixCandidateRow,
  SeatMatrixHistoryItem,
  SeatMatrixShiftRow,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

/** [Scope: TENANT_DB] Command and candidate repository for manager seats matrix. */
@Injectable()
export class ManagerSeatsMatrixRepository extends ManagerSeatsMatrixRepositoryBase {
  async releaseSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    scopedBranchId: string | undefined,
    actor: ManagerSeatsMatrixActorContext,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const seatRows = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_seats WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, seatId],
    )) as Array<{ id: string; branch_id: string; status: string }>;
    const seat = seatRows[0];
    if (!seat) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    if (scopedBranchId && seat.branch_id !== scopedBranchId) throw new ManagerSeatsMatrixForbiddenException('Cross-branch seat release denied');

    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    await manager.query(
      `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, seat.branch_id, seatId],
    );
    const rawFreed: unknown = await manager.query(
      `UPDATE public.admin_members SET seat_id = NULL, revision = revision + 1, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid AND deleted_at IS NULL RETURNING id`, [libraryId, seat.branch_id, seatId]);
    const freedMembers = (Array.isArray(rawFreed) && Array.isArray(rawFreed[0]) ? rawFreed[0] : Array.isArray(rawFreed) ? rawFreed : []) as Array<{ id: string }>;
    await manager.query(
      `UPDATE public.manager_seat_allocation_history SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum, occupied_till = $4::date, updated_at = NOW() WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
      [libraryId, seat.branch_id, seatId, businessDate],
    );
    const outboxEvents: ManagerSeatsMatrixOutboxEventItem[] = [
      { eventType: MANAGER_SEATS_MATRIX_EVENTS.SEAT_VACATED, aggregateId: seatId, payload: { seatId, branchId: seat.branch_id, releasedMemberCount: freedMembers.length } },
      ...freedMembers.map((m) => ({ eventType: MANAGER_SEATS_MATRIX_EVENTS.MEMBER_UPDATED, aggregateId: m.id, payload: { memberId: m.id, seatId: null, branchId: seat.branch_id } })),
    ];
    await recordSeatMatrixAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SEAT_RELEASED', resourceId: seatId, detail: `Seat released (${freedMembers.length} member(s))`,
      oldValue: { status: seat.status }, newValue: { status: 'FREE', branchId: seat.branch_id }, outboxEvents,
    });
    return this.getSeatMatrixItemById(manager, libraryId, seatId, businessDate);
  }

  async listCandidates(manager: EntityManager, libraryId: string, branchId?: string): Promise<SeatMatrixCandidateRow[]> {
    if (branchId) await assertBranchBelongsToLibrary(manager, libraryId, branchId);
    const params: unknown[] = branchId ? [libraryId, branchId, MANAGER_SEATS_MATRIX_MAX_CANDIDATES] : [libraryId, MANAGER_SEATS_MATRIX_MAX_CANDIDATES];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    const limitIdx = branchId ? 3 : 2;
    return (await manager.query(
      `SELECT m.id, m.name, COALESCE(m.member_code, '') AS "smartId", m.phone, COALESCE(m.gender, '') AS gender,
              COALESCE(m.department, m.category, '') AS exam, COALESCE(sh.name, '') AS "preferredShift"
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum${branchClause}
        ORDER BY m.name ASC, m.id ASC LIMIT $${limitIdx}`,
      params,
    )) as SeatMatrixCandidateRow[];
  }

  async listBranchShifts(manager: EntityManager, libraryId: string, branchId?: string): Promise<SeatMatrixShiftRow[]> {
    if (branchId) await assertBranchBelongsToLibrary(manager, libraryId, branchId);
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND sh.branch_id = $2::uuid' : '';
    return (await manager.query(
      `SELECT sh.id, sh.name, sh.start_time AS "startTime", sh.end_time AS "endTime", sh.capacity, sh.active
         FROM public.admin_shifts sh
        WHERE sh.library_id = $1::uuid AND sh.deleted_at IS NULL AND sh.active = true${branchClause}
        ORDER BY sh.start_time ASC, sh.name ASC, sh.id ASC
        LIMIT 100`,
      params,
    )) as SeatMatrixShiftRow[];
  }

  async listSeatHistory(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    branchId?: string,
  ): Promise<SeatMatrixHistoryItem[]> {
    if (branchId) await assertBranchBelongsToLibrary(manager, libraryId, branchId);
    const params: unknown[] = branchId ? [libraryId, seatId, branchId] : [libraryId, seatId];
    const branchClause = branchId ? ' AND h.branch_id = $3::uuid' : '';
    return (await manager.query(
      `SELECT h.id,
              COALESCE(m.name, '') AS "studentName",
              COALESCE(m.member_code, '') AS "smartId",
              COALESCE(sh.name, '') AS "shiftName",
              h.occupied_from::text AS "occupiedFrom",
              h.occupied_till::text AS "occupiedTill",
              h.duration_days AS "durationDays",
              h.reason,
              h.status
         FROM public.manager_seat_allocation_history h
         LEFT JOIN public.admin_members m
           ON m.id = h.member_id AND m.library_id = h.library_id AND m.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh
           ON sh.id = h.shift_id AND sh.library_id = h.library_id AND sh.deleted_at IS NULL
        WHERE h.library_id = $1::uuid AND h.seat_id = $2::uuid AND h.deleted_at IS NULL${branchClause}
        ORDER BY h.occupied_from DESC, h.created_at DESC, h.id DESC
        LIMIT 25`,
      params,
    )) as SeatMatrixHistoryItem[];
  }

  async createSeat(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerMatrixSeatDto,
    scopedBranchId: string | undefined,
    actor: ManagerSeatsMatrixActorContext,
  ): Promise<ManagerSeatMatrixItemDomain> {
    let branchId = scopedBranchId ?? null;
    if (branchId) {
      await assertBranchBelongsToLibrary(manager, libraryId, branchId);
    } else {
      const settingsRows = (await manager.query(
        `SELECT branch_id FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ branch_id: string }>;
      branchId = settingsRows[0]?.branch_id ?? null;
    }
    if (!branchId) {
      const branchRows = (await manager.query(
        `SELECT id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ id: string }>;
      branchId = branchRows[0]?.id ?? null;
    }
    if (!branchId) throw new ManagerSeatsMatrixNotFoundException('No active branch found for seat creation');

    const seatCode = (sanitizeMatText(dto.seatCode, 32) ?? '').toUpperCase();
    if (!seatCode) throw new ManagerSeatsMatrixValidationException('Valid seatCode is required');
    const dup = (await manager.query(
      `SELECT id FROM public.admin_seats WHERE library_id = $1::uuid AND branch_id = $2::uuid AND UPPER(seat_code) = $3 AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, seatCode],
    )) as Array<{ id: string }>;
    if (dup[0]) throw new ManagerSeatsMatrixConflictException(`Seat ${seatCode} already exists`);

    const seatId = randomUUID();
    const status = dto.status ?? 'FREE';
    const wing = sanitizeMatText(dto.wing, 64) ?? null;
    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    await manager.query(
      `INSERT INTO public.admin_seats (id, library_id, branch_id, seat_code, zone_label, status) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::public.admin_seats_status_enum)`,
      [seatId, libraryId, branchId, seatCode, wing, status],
    );
    await recordSeatMatrixAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SEAT_CREATED', resourceId: seatId, detail: `Created seat ${seatCode}`,
      oldValue: {}, newValue: { seatCode, branchId, wing, status },
      outboxEvents: [{ eventType: MANAGER_SEATS_MATRIX_EVENTS.SEAT_CREATED, aggregateId: seatId, payload: { seatId, seatCode, branchId, status } }],
    });
    return this.getSeatMatrixItemById(manager, libraryId, seatId, businessDate);
  }

  async updateSeat(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
    dto: UpdateManagerMatrixSeatDto,
    scopedBranchId: string | undefined,
    actor: ManagerSeatsMatrixActorContext,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const existingRows = (await manager.query(
      `SELECT id, branch_id, status, zone_label FROM public.admin_seats WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, seatId],
    )) as Array<{ id: string; branch_id: string; status: string; zone_label: string | null }>;
    const existing = existingRows[0];
    if (!existing) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    if (scopedBranchId && existing.branch_id !== scopedBranchId) throw new ManagerSeatsMatrixForbiddenException('Cross-branch seat update denied');
    if (dto.status === 'MAINTENANCE' && existing.status === 'OCCUPIED') throw new ManagerSeatsMatrixConflictException('Release occupied seat before setting maintenance mode');

    const businessDate = await resolveTenantBusinessDate(manager, libraryId);
    const wing = sanitizeMatText(dto.wing, 64) ?? null;
    const note = sanitizeMatText(dto.maintenanceNote, 255) ?? null;
    await manager.query(
      `UPDATE public.admin_seats
          SET status = COALESCE($4::public.admin_seats_status_enum, status),
              zone_label = COALESCE($5, zone_label),
              maintenance_note = COALESCE($6, maintenance_note),
              last_maintenance_date = CASE WHEN $4::public.admin_seats_status_enum = 'MAINTENANCE'::public.admin_seats_status_enum THEN $7::date ELSE last_maintenance_date END,
              revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, existing.branch_id, seatId, dto.status ?? null, wing, note, businessDate],
    );
    await recordSeatMatrixAuditAndOutbox(manager, {
      actor, libraryId, operation: 'SEAT_UPDATED', resourceId: seatId, detail: `Updated seat status/zone`,
      oldValue: { status: existing.status, wing: existing.zone_label }, newValue: { status: dto.status ?? existing.status, wing: wing ?? existing.zone_label },
      outboxEvents: [{ eventType: MANAGER_SEATS_MATRIX_EVENTS.STATUS_UPDATED, aggregateId: seatId, payload: { seatId, branchId: existing.branch_id, status: dto.status ?? existing.status } }],
    });
    return this.getSeatMatrixItemById(manager, libraryId, seatId, businessDate);
  }

  async swapSeats(
    manager: EntityManager,
    libraryId: string,
    dto: SwapManagerMatrixSeatsDto,
    scopedBranchId: string | undefined,
    actor: ManagerSeatsMatrixActorContext,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const businessDate = await executeSeatSwapTx(manager, libraryId, dto, scopedBranchId, actor);
    return this.getSeatMatrixItemById(manager, libraryId, dto.targetSeatId, businessDate);
  }
}
