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
      `SELECT id, price_minor::int AS "priceMinor", duration_days AS "durationDays",
              COALESCE(duration_label, '') AS "durationLabel", name
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE'
        ORDER BY price_minor ASC
        LIMIT 100`,
      [libraryId],
    )) as Array<{ id: string; name: string; priceMinor: number; durationDays: number; durationLabel: string }>;

    const shifts = (await manager.query(
      `SELECT id, name, start_time AS "startTime", end_time AS "endTime", capacity,
              COALESCE(monthly_price_minor, 0)::int AS "monthlyPriceMinor"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND active = true
        ORDER BY start_time ASC
        LIMIT 100`,
      [libraryId, branchId],
    )) as Array<{ id: string; name: string; startTime: string; endTime: string; capacity: number; monthlyPriceMinor: number }>;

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

    const referrers = (await manager.query(
      `SELECT id, member_code AS "memberCode", name
         FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL AND status = 'ACTIVE'
        ORDER BY name ASC
        LIMIT 100`,
      [libraryId, branchId],
    )) as Array<{ id: string; memberCode: string; name: string }>;

    const policyRows = (await manager.query(
      `SELECT monthly_rent_minor::int AS "monthlyRentMinor",
              security_deposit_minor::int AS "securityDepositMinor"
         FROM public.admin_locker_policies
        WHERE library_id = $1::uuid AND (branch_id = $2::uuid OR branch_id IS NULL) AND deleted_at IS NULL
        ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC
        LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ monthlyRentMinor: number; securityDepositMinor: number }>;

    return {
      plans,
      shifts,
      availableSeats,
      availableLockers,
      referrers,
      lockerPolicy: policyRows[0] ?? null,
    };
  }

  async getBranchContext(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ branchId: string | null; branchName: string | null }> {
    const settingsRows = (await manager.query(
      `SELECT s.branch_id AS "branchId", b.name AS "branchName"
         FROM public.admin_branch_settings s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
        WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
        ORDER BY s.created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string; branchName: string | null }>;
    if (settingsRows[0]?.branchId) {
      return { branchId: settingsRows[0].branchId, branchName: settingsRows[0].branchName ?? null };
    }
    const branchRows = (await manager.query(
      `SELECT id AS "branchId", name AS "branchName"
         FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string; branchName: string | null }>;
    return { branchId: branchRows[0]?.branchId ?? null, branchName: branchRows[0]?.branchName ?? null };
  }
}
