// RESPONSIBILITY: Pure BigInt minor-unit helpers and SQL-row to domain mapper for lockers (Rule 89).
// FLOW: repositories -> manager-lockers-management.mapper.ts -> ManagerLockerItemDomain

import { ManagerLockersManagementValidationException } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';

import type {
  ManagerLockerCellStatus,
  ManagerLockerItemDomain,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type { ManagerLockerSqlRow } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

export function parseSafeLockerMinor(raw: string | number | null | undefined, field: string): bigint {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerLockersManagementValidationException(`Invalid minor-unit integer for ${field}`);
  }
  return BigInt(str);
}

export function lockerMinorToSafeNumber(value: bigint, field: string): number {
  if (value < 0n) return 0;
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerLockersManagementValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(value);
}

export function mapLockerCellStatus(raw: string): ManagerLockerCellStatus {
  const norm = raw.toUpperCase();
  if (norm === 'MAINTENANCE') return 'maintenance';
  if (norm === 'OCCUPIED') return 'occupied';
  return 'free';
}

export class ManagerLockersManagementMapper {
  static toDomain(row: ManagerLockerSqlRow): ManagerLockerItemDomain {
    const fineBig = parseSafeLockerMinor(row.lost_key_fine_minor_text, 'lostKeyFineMinor');
    const heldBig = parseSafeLockerMinor(row.held_deposit_minor_text, 'heldDepositMinor');
    return {
      uuid: row.uuid,
      id: row.locker_code,
      status: mapLockerCellStatus(row.status),
      ...(row.student_name ? { student: row.student_name } : {}),
      ...(row.smart_id ? { smartId: row.smart_id } : {}),
      ...(row.seat_number ? { location: row.seat_number } : {}),
      ...(row.key_number ? { keyNumber: row.key_number } : {}),
      ...(row.allotted_date ? { allottedDate: row.allotted_date } : {}),
      ...(row.expiry_date ? { expiryDate: row.expiry_date } : {}),
      lostKeyReported: Boolean(row.lost_key_reported),
      lostKeyFineMinor: lockerMinorToSafeNumber(fineBig, 'lostKeyFineMinor'),
      heldDepositMinor: lockerMinorToSafeNumber(heldBig, 'heldDepositMinor'),
    };
  }
}
