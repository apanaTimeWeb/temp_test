// RESPONSIBILITY: BigInt-safe minor-unit parser and pure SQL-to-domain mapper (Rule 89, 109).
// FLOW: repositories -> ManagerMembersNewAdmissionMapper -> domain objects

import type { ManagerNewAdmissionMemberDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { InsertedMemberRow } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-rows.types.js';

export function parseSafeAdmissionMinor(raw: string | number | bigint | null | undefined): number {
  if (raw === null || raw === undefined) return 0;
  const big = typeof raw === 'bigint' ? raw : BigInt(String(raw).trim() || '0');
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (big > maxSafe) return Number.MAX_SAFE_INTEGER;
  if (big < -maxSafe) return -Number.MAX_SAFE_INTEGER;
  return Number(big);
}

export class ManagerMembersNewAdmissionMapper {
  static toMemberDomain(row: InsertedMemberRow): ManagerNewAdmissionMemberDomain {
    return {
      id: row.id,
      smartId: row.member_code,
      name: row.name,
      phone: row.phone,
      email: row.email,
      branchId: row.branch_id,
      shiftId: row.shift_id,
      seatId: row.seat_id,
      lockerId: row.locker_id,
      planId: row.plan_id,
      status: row.status,
      feeStatus: row.fee_status,
      joinDate: row.join_date,
      expiryDate: row.expiry_date,
      totalPaidMinor: parseSafeAdmissionMinor(row.total_paid_minor),
      dueFeeMinor: parseSafeAdmissionMinor(row.due_fee_minor),
      currency: row.currency,
    };
  }
}
