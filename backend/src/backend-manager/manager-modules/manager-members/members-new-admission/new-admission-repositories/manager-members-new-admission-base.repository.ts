// RESPONSIBILITY: Transactional SQL repository for manager new member admission, options lookup, and seat/locker/subscription/payment creation.
// FLOW: ManagerMembersNewAdmissionRepository -> ManagerMembersNewAdmissionRepositoryBase -> PostgreSQL (admin_membership_plans, admin_shifts, admin_seats, admin_lockers)

import type { EntityManager } from 'typeorm';
import type { ManagerNewAdmissionOptionsDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';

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
        ORDER BY price_minor ASC
        LIMIT 100`,
      [libraryId],
    )) as Array<{ id: string; name: string; priceMinor: number; durationDays: number }>;

    const shifts = (await manager.query(
      `SELECT id, name, start_time AS "startTime", end_time AS "endTime", capacity
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND active = true
        ORDER BY start_time ASC
        LIMIT 100`,
      [libraryId, branchId],
    )) as Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number }>;

    const availableSeats = (await manager.query(
      `SELECT id, seat_code AS "seatCode", zone_label AS "zoneLabel", shift_id AS "shiftId"
         FROM public.admin_seats
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'FREE'
        ORDER BY seat_code ASC
        LIMIT 500`,
      [libraryId, branchId],
    )) as Array<{ id: string; seatCode: string; zoneLabel: string | null; shiftId: string | null }>;

    const availableLockers = (await manager.query(
      `SELECT id, locker_code AS "lockerCode", key_number AS "keyNumber"
         FROM public.admin_lockers
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'FREE'
        ORDER BY locker_code ASC
        LIMIT 500`,
      [libraryId, branchId],
    )) as Array<{ id: string; lockerCode: string; keyNumber: string | null }>;

    return { plans, shifts, availableSeats, availableLockers };
  }
}
