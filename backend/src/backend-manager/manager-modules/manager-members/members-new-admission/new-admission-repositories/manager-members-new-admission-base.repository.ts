// RESPONSIBILITY: Transactional SQL repository for manager new member admission, options lookup, and seat/locker/subscription/payment creation.
// FLOW: ManagerMembersNewAdmissionRepository -> ManagerMembersNewAdmissionRepositoryBase -> PostgreSQL (admin_membership_plans, admin_shifts, admin_seats, admin_lockers)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerNewAdmissionConflictException,
  ManagerNewAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerNewAdmissionMemberDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { CreateManagerNewAdmissionDto } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';

interface PlanLookupRow {
  id: string;
  price_minor: string;
  duration_days: number;
  currency: string;
}

interface SeatLookupRow {
  id: string;
  status: string;
}

interface LockerLookupRow {
  id: string;
  status: string;
}

interface InsertedMemberRow {
  id: string;
  member_code: string;
  name: string;
  phone: string;
  email: string | null;
  branch_id: string;
  shift_id: string | null;
  seat_id: string | null;
  locker_id: string | null;
  plan_id: string | null;
  status: string;
  fee_status: string;
  join_date: string;
  expiry_date: string | null;
  total_paid_minor: string;
  due_fee_minor: string;
  currency: string;
}

/**
 * [Scope: TENANT_DB] manager-members-new-admission-base.repository implementation.
 */
export abstract class ManagerMembersNewAdmissionRepositoryBase {
  async getAdmissionOptions(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
  ): Promise<ManagerNewAdmissionOptionsDomain> {
    const plans = (await manager.query(
      `SELECT id, price_minor::int AS "priceMinor", duration_days AS "durationDays", name
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE'
        ORDER BY price_minor ASC`,
      [libraryId],
    )) as Array<{ id: string; name: string; priceMinor: number; durationDays: number }>;

    const shifts = (await manager.query(
      `SELECT id, name, start_time AS "startTime", end_time AS "endTime", capacity
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND active = true
        ORDER BY start_time ASC`,
      [libraryId, branchId],
    )) as Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number }>;

    const availableSeats = (await manager.query(
      `SELECT id, seat_code AS "seatCode", zone_label AS "zoneLabel", shift_id AS "shiftId"
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'AVAILABLE'
        ORDER BY seat_code ASC`,
      [libraryId, branchId],
    )) as Array<{ id: string; seatCode: string; zoneLabel: string | null; shiftId: string | null }>;

    const availableLockers = (await manager.query(
      `SELECT id, locker_code AS "lockerCode", key_number AS "keyNumber"
         FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'AVAILABLE'
        ORDER BY locker_code ASC`,
      [libraryId, branchId],
    )) as Array<{ id: string; lockerCode: string; keyNumber: string | null }>;

    return { plans, shifts, availableSeats, availableLockers };
  }
}
