// RESPONSIBILITY: Pure SQL-row to domain mapper with BigInt-safe minor-unit conversion (Rule 89, 109).
// FLOW: repositories -> ManagerMembersGroupAdmissionMapper -> ManagerGroupAdmissionDomain

import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type { ManagerGroupSqlRow } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

export function parseSafeGroupMinor(raw: string | number | bigint | null | undefined): number {
  if (raw === null || raw === undefined) return 0;
  const big = typeof raw === 'bigint' ? raw : BigInt(String(raw).trim() || '0');
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (big > maxSafe) return Number.MAX_SAFE_INTEGER;
  if (big < -maxSafe) return -Number.MAX_SAFE_INTEGER;
  return Number(big);
}

export class ManagerMembersGroupAdmissionMapper {
  static toGroupDomain(
    row: ManagerGroupSqlRow,
    members?: ManagerGroupAdmissionMemberSummary[],
  ): ManagerGroupAdmissionDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      groupName: row.group_name,
      organizationName: row.organization_name,
      coordinatorName: row.coordinator_name,
      coordinatorPhone: row.coordinator_phone,
      planId: row.plan_id,
      memberCount: Number(row.member_count),
      discountMinor: parseSafeGroupMinor(row.discount_minor),
      totalFeeMinor: parseSafeGroupMinor(row.total_fee_minor),
      ...(row.due_minor !== undefined && row.due_minor !== null ? { dueMinor: parseSafeGroupMinor(row.due_minor) } : {}),
      currency: row.currency,
      status: row.status,
      ...(row.shift_name ? { shiftName: row.shift_name } : {}),
      ...(row.created_at ? { createdAt: row.created_at } : {}),
      ...(members ? { members } : {}),
    };
  }
}
