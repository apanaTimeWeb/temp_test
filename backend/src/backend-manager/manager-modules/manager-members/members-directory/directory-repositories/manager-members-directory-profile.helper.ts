// RESPONSIBILITY: Branch-scoped profile lookup, phone blacklist/dup guards, and atomic seat/locker/history swaps.
// FLOW: ManagerMembersDirectoryRepository.updateMemberProfile -> manager-members-directory-profile.helper.ts

import { randomUUID } from 'node:crypto';

import { MANAGER_MEMBERS_DIRECTORY_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import { ManagerMembersDirectoryConflictException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { UpdateManagerMemberProfileDto } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';

export interface ResolvedMemberRefs {
  readonly planId: string | null;
  readonly shiftId: string | null;
  readonly additionalShiftIds: string[];
  readonly hasShiftUpdate: boolean;
  readonly seatId: string | null;
  readonly lockerId: string | null;
  readonly clearSeat: boolean;
  readonly clearLocker: boolean;
}

type OutboxEvent = { eventType: string; aggregateId: string; payload: Record<string, unknown> };

export async function assertProfilePhoneAllowed(
  manager: EntityManager, libraryId: string, branchId: string, memberId: string, newPhone?: string,
): Promise<void> {
  const digits = String(newPhone ?? '').replace(/\D/g, '').slice(-10);
  if (digits.length < 7) return;
  const banRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, branchId, digits],
  )) as Array<{ id: string }>;
  if (banRows[0]) throw new ManagerMembersDirectoryConflictException('Phone number belongs to a blacklisted entry');
  const dupRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND id <> $2::uuid AND deleted_at IS NULL AND status::text = 'ACTIVE'
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, memberId, digits],
  )) as Array<{ id: string }>;
  if (dupRows[0]) throw new ManagerMembersDirectoryConflictException('Another active member already uses this phone number');
}

export async function resolveBranchScopedMemberRefs(
  manager: EntityManager, libraryId: string, branchId: string, memberId: string,
  currentSeatId: string | null, currentLockerId: string | null, dto: UpdateManagerMemberProfileDto,
): Promise<ResolvedMemberRefs> {
  let planId: string | null = null;
  if (dto.type?.trim()) {
    const rows = (await manager.query(
      `SELECT id FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(name) = LOWER($2)
          AND (NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($3::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $3::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), ''))
        LIMIT 1`,
      [libraryId, dto.type.trim(), branchId],
    )) as Array<{ id: string }>;
    planId = rows[0]?.id ?? null;
    if (!planId) throw new ManagerMembersDirectoryConflictException(`Membership plan "${dto.type.trim()}" was not found for this branch`);
  }

  let shiftId: string | null = null;
  const additionalShiftIds: string[] = [];
  const hasShiftUpdate = Boolean(dto.shift?.trim());
  if (hasShiftUpdate && dto.shift) {
    const tokens = Array.from(new Set(
      dto.shift.split('+').map((p) => p.split('(')[0].trim()).filter(Boolean),
    ));
    const resolvedIds: string[] = [];
    for (const token of tokens) {
      const escaped = token.replaceAll(/[\\%_]/g, '\\$&');
      const rows = (await manager.query(
        `SELECT id FROM public.admin_shifts WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
          AND (LOWER(name) = LOWER($3) OR LOWER(name) LIKE LOWER($4) ESCAPE '\\')
          ORDER BY (LOWER(name) = LOWER($3)) DESC, created_at ASC LIMIT 1`,
        [libraryId, branchId, token, `%${escaped}%`],
      )) as Array<{ id: string }>;
      if (rows[0]?.id && !resolvedIds.includes(rows[0].id)) resolvedIds.push(rows[0].id);
      if (!rows[0]?.id) throw new ManagerMembersDirectoryConflictException(`Shift "${token}" was not found for this branch`);
    }
    shiftId = resolvedIds[0] ?? null;
    additionalShiftIds.push(...resolvedIds.slice(1));
  }

  const clearSeat = Boolean(dto.clearSeat) || dto.seat?.trim().toLowerCase() === 'none';
  let seatId: string | null = null;
  if (!clearSeat && dto.seat?.trim()) {
    const rows = (await manager.query(
      `SELECT id, status::text AS status FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND LOWER(seat_code) = LOWER($3)
        LIMIT 1 FOR UPDATE`,
      [libraryId, branchId, dto.seat.trim()],
    )) as Array<{ id: string; status: string }>;
    if (!rows[0]) throw new ManagerMembersDirectoryConflictException(`Seat "${dto.seat.trim()}" was not found in this branch`);
    if (rows[0].status !== 'FREE') {
      const requestedShiftIds = [shiftId, ...additionalShiftIds].filter((x): x is string => Boolean(x));
      if (requestedShiftIds.length > 0 && (rows[0].status === 'OCCUPIED' || rows[0].status === 'EXPIRING')) {
        await assertProfileSeatShiftsCompatible(manager, libraryId, branchId, rows[0].id, memberId, requestedShiftIds, dto.seat.trim());
      } else if (rows[0].id !== currentSeatId) {
        throw new ManagerMembersDirectoryConflictException('Target seat is not available');
      }
    }
    seatId = rows[0].id;
  } else if (!clearSeat && hasShiftUpdate && currentSeatId) {
    const requestedShiftIds = [shiftId, ...additionalShiftIds].filter((x): x is string => Boolean(x));
    if (requestedShiftIds.length > 0) {
      await assertProfileSeatShiftsCompatible(manager, libraryId, branchId, currentSeatId, memberId, requestedShiftIds, 'current seat');
    }
  }

  const clearLocker = Boolean(dto.clearLocker) || dto.locker?.trim().toLowerCase() === 'none';
  let lockerId: string | null = null;
  if (!clearLocker && dto.locker?.trim()) {
    const rows = (await manager.query(
      `SELECT id, status::text AS status FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND LOWER(locker_code) = LOWER($3)
        LIMIT 1 FOR UPDATE`,
      [libraryId, branchId, dto.locker.trim()],
    )) as Array<{ id: string; status: string }>;
    if (!rows[0]) throw new ManagerMembersDirectoryConflictException(`Locker "${dto.locker.trim()}" was not found in this branch`);
    if (rows[0].id !== currentLockerId && rows[0].status !== 'FREE') {
      throw new ManagerMembersDirectoryConflictException('Target locker is not available');
    }
    lockerId = rows[0].id;
  }

  return { planId, shiftId, additionalShiftIds, hasShiftUpdate, seatId, lockerId, clearSeat, clearLocker };
}

function isProfileFullDay(name?: string | null): boolean {
  return Boolean(name && /\bfull[\s_-]*day\b|\b24\s*(?:h|hr|hour)/i.test(name));
}

function parseProfileMinutes(t?: string | null): number | null {
  const m = String(t ?? '').trim().match(/^(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function profileShiftIntervals(start?: string | null, end?: string | null): Array<[number, number]> {
  const s = parseProfileMinutes(start), e = parseProfileMinutes(end);
  if (s === null || e === null) return [];
  if (s === e) return [[0, 1440]];
  return e > s ? [[s, e]] : [[s, 1440], [0, e]];
}

function profileShiftsOverlap(aStart?: string | null, aEnd?: string | null, bStart?: string | null, bEnd?: string | null): boolean {
  const a = profileShiftIntervals(aStart, aEnd), b = profileShiftIntervals(bStart, bEnd);
  return a.some(([s1, e1]) => b.some(([s2, e2]) => s1 < e2 && s2 < e1));
}

async function assertProfileSeatShiftsCompatible(
  manager: EntityManager, libraryId: string, branchId: string, seatId: string, memberId: string, requestedShiftIds: string[], seatLabel: string,
): Promise<void> {
  const occRows = (await manager.query(
    `SELECT m.name, m.shift_id::text AS shift_id, m.additional_shift_ids AS extra_ids, sh.name AS shift_name, sh.start_time, sh.end_time
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.seat_id = $3::uuid
        AND m.id <> $4::uuid AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.deleted_at IS NULL`,
    [libraryId, branchId, seatId, memberId],
  )) as Array<{ name: string; shift_id: string | null; extra_ids: string[] | null; shift_name: string | null; start_time?: string | null; end_time?: string | null }>;
  if (occRows.length === 0) return;
  const allIds = Array.from(new Set([...requestedShiftIds, ...occRows.flatMap((o) => [o.shift_id, ...(o.extra_ids ?? [])]).filter(Boolean) as string[]]));
  const metaRows = (await manager.query(
    `SELECT id::text AS id, name, start_time, end_time FROM public.admin_shifts
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = ANY($3::uuid[]) AND deleted_at IS NULL`,
    [libraryId, branchId, allIds],
  )) as Array<{ id: string; name?: string | null; start_time?: string | null; end_time?: string | null }>;
  const metaMap = new Map(metaRows.map((s) => [s.id.toLowerCase(), s]));
  for (const reqId of requestedShiftIds) {
    const reqMeta = metaMap.get(reqId.toLowerCase());
    for (const occ of occRows) {
      const occIds = Array.from(new Set([occ.shift_id, ...(occ.extra_ids ?? [])].filter(Boolean) as string[]));
      if (isProfileFullDay(reqMeta?.name) || occIds.some((id) => id.toLowerCase() === reqId.toLowerCase())) {
        throw new ManagerMembersDirectoryConflictException(`Seat ${seatLabel} is already occupied in ${occ.shift_name ?? 'selected shift'} by ${occ.name}. Choose a vacant seat.`);
      }
      for (const occId of occIds) {
        const om = metaMap.get(occId.toLowerCase());
        if (isProfileFullDay(om?.name ?? occ.shift_name) || profileShiftsOverlap(reqMeta?.start_time, reqMeta?.end_time, om?.start_time ?? occ.start_time, om?.end_time ?? occ.end_time)) {
          throw new ManagerMembersDirectoryConflictException(`Seat ${seatLabel} is already occupied in an overlapping shift (${om?.name ?? occ.shift_name ?? 'active'}) by ${occ.name}. Choose a vacant seat.`);
        }
      }
    }
  }
}

export async function swapMemberSeats(
  manager: EntityManager, libraryId: string, branchId: string,
  oldSeatId: string | null, newSeatId: string | null,
  ctx?: { readonly memberId: string; readonly shiftId: string | null; readonly lockerId: string | null; readonly businessDate: string; readonly clearSeat: boolean },
): Promise<OutboxEvent[]> {
  const effectiveNew = ctx?.clearSeat ? null : newSeatId;
  if (!ctx?.clearSeat && (!effectiveNew || effectiveNew === oldSeatId)) return [];
  const events: OutboxEvent[] = [];
  if (oldSeatId && oldSeatId !== effectiveNew) {
    const remainingRows = (await manager.query(
      `SELECT 1 AS ok FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND seat_id = $3::uuid
          AND ($4::uuid IS NULL OR id <> $4::uuid)
          AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, branchId, oldSeatId, ctx?.memberId ?? null],
    )) as Array<{ ok: number }>;
    if (remainingRows.length === 0) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, branchId, oldSeatId],
      );
      events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: oldSeatId, payload: { branchId, status: 'FREE' } });
    }
    if (ctx) {
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'RELEASED'::public.manager_seat_allocation_history_status_enum,
                occupied_till = CASE WHEN $3::date >= occupied_from THEN $3::date ELSE NULL END,
                duration_days = CASE WHEN $3::date >= occupied_from THEN GREATEST(0, ($3::date - occupied_from)) ELSE 0 END,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $4::uuid AND status = 'ACTIVE'::public.manager_seat_allocation_history_status_enum AND deleted_at IS NULL`,
        [libraryId, branchId, ctx.businessDate, ctx.memberId],
      );
    }
  }
  if (effectiveNew && effectiveNew !== oldSeatId) {
    await manager.query(
      `UPDATE public.admin_seats SET status = 'OCCUPIED'::public.admin_seats_status_enum, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, effectiveNew],
    );
    if (ctx) {
      await manager.query(
        `INSERT INTO public.manager_seat_allocation_history (id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, 30, 'Seat Change', 'ACTIVE'::public.manager_seat_allocation_history_status_enum)`,
        [randomUUID(), libraryId, branchId, effectiveNew, ctx.memberId, ctx.shiftId, ctx.lockerId, ctx.businessDate],
      );
    }
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.SEAT_STATUS_UPDATED, aggregateId: effectiveNew, payload: { branchId, status: 'OCCUPIED' } });
  }
  return events;
}

export async function swapMemberLockers(
  manager: EntityManager, libraryId: string, branchId: string, memberId: string,
  oldLockerId: string | null, newLockerId: string | null, clearLocker: boolean, businessDate: string, actorId: string | null,
): Promise<OutboxEvent[]> {
  const effectiveNew = clearLocker ? null : newLockerId;
  if (!clearLocker && (!effectiveNew || effectiveNew === oldLockerId)) return [];
  const events: OutboxEvent[] = [];
  if (oldLockerId && oldLockerId !== effectiveNew) {
    await manager.query(
      `UPDATE public.admin_lockers SET status = 'FREE'::public.admin_lockers_status_enum, allotted_member_id = NULL, allotted_date = NULL, expiry_date = NULL, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, oldLockerId],
    );
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.LOCKER_UPDATED, aggregateId: oldLockerId, payload: { branchId, status: 'FREE' } });
  }
  if (effectiveNew && effectiveNew !== oldLockerId) {
    await manager.query(
      `UPDATE public.admin_lockers SET status = 'OCCUPIED'::public.admin_lockers_status_enum, allotted_member_id = $4::uuid, allotted_date = $5::date, allotted_by_staff_id = $6::uuid, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, branchId, effectiveNew, memberId, businessDate, actorId],
    );
    events.push({ eventType: MANAGER_MEMBERS_DIRECTORY_EVENTS.LOCKER_UPDATED, aggregateId: effectiveNew, payload: { branchId, memberId, status: 'OCCUPIED' } });
  }
  return events;
}
