// RESPONSIBILITY: Pure SQL-row to domain/candidate mapper with BigInt-safe minor conversion (Rule 89, 109).
// FLOW: repositories -> ManagerMembersIdCardGeneratorMapper -> domain objects

import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import type {
  ManagerIdCardCandidateDto,
  ManagerIdCardCandidateSqlRow,
  ManagerIdCardSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-types/manager-members-id-card-generator.types.js';

export function parseSafeIdCardMinor(raw: string | number | bigint | null | undefined): number {
  if (raw === null || raw === undefined) return 0;
  const big = typeof raw === 'bigint' ? raw : BigInt(String(raw).trim() || '0');
  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (big > maxSafe) return Number.MAX_SAFE_INTEGER;
  if (big < -maxSafe) return -Number.MAX_SAFE_INTEGER;
  return Number(big);
}

export class ManagerMembersIdCardGeneratorMapper {
  static toCardDomain(row: ManagerIdCardSqlRow): ManagerMemberIdCardDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      memberId: row.member_id,
      memberName: row.member_name,
      smartId: row.member_code ?? row.member_id.slice(0, 8).toUpperCase(),
      phone: row.phone,
      shift: row.shift_name ?? 'Unassigned',
      seat: row.seat_code ?? 'Unassigned',
      cardNumber: row.card_number,
      qrPayload: row.qr_payload,
      templateCode: row.template_code,
      issuedDate: row.issued_date,
      expiryDate: row.expiry_date,
      printCount: Number(row.print_count),
      status: row.status,
    };
  }

  static toCandidateDto(row: ManagerIdCardCandidateSqlRow): ManagerIdCardCandidateDto {
    return {
      ...row,
      smartId: row.smartId ?? row.id.slice(0, 8).toUpperCase(),
      dueMinor: parseSafeIdCardMinor(row.dueMinor),
      printCount: Number(row.printCount),
    };
  }
}
