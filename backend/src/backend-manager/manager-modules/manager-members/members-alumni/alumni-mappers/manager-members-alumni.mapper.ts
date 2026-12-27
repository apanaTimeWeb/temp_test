// RESPONSIBILITY: Pure BigInt minor-unit helpers and domain mapper for members alumni (Rule 89).
// FLOW: repositories -> manager-members-alumni.mapper.ts -> ManagerMembersAlumniDomain

import { ManagerMembersAlumniValidationException } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';

import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type { ManagerAlumniSqlRow } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

export function parseSafeAlumniMinor(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerMembersAlumniValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function alumniMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerMembersAlumniValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

export function minorToMajorRoundedBigInt(minorText: string | null | undefined): number {
  const big = parseSafeAlumniMinor(minorText, 'heldDepositMinor');
  if (big <= 0n) return 0;
  return alumniMinorToSafeNumber((big + 50n) / 100n, 'securityDeposit');
}

export class ManagerMembersAlumniMapper {
  static toDomain(row: ManagerAlumniSqlRow): ManagerMembersAlumniDomain {
    const depBig = parseSafeAlumniMinor(row.deposit_amount_minor_text, 'depositAmountMinor');
    const liveHeldBig = parseSafeAlumniMinor(row.live_held_deposit_minor_text ?? '0', 'liveHeldDepositMinor');
    const hasLiveHeld = liveHeldBig > 0n;
    const effectiveStatus = hasLiveHeld ? 'HELD' : row.deposit_settlement_status;
    const effectiveAmountBig = hasLiveHeld ? liveHeldBig : depBig;
    return {
      id: row.id,
      branchId: row.branch_id,
      memberId: row.member_id,
      ...(row.member_code ? { memberCode: row.member_code } : {}),
      name: row.name,
      phone: row.phone ?? '',
      leftDate: row.left_date,
      duration: row.duration_label ?? '',
      exam: row.exam_name ?? '',
      currentStatus: row.current_status,
      ...(row.designation ? { designation: row.designation } : {}),
      ...(row.testimonial ? { testimonial: row.testimonial } : {}),
      depositSettlementStatus: effectiveStatus,
      depositAmountMinor: alumniMinorToSafeNumber(effectiveAmountBig, 'depositAmountMinor'),
      currency: row.currency || 'INR',
    };
  }
}
