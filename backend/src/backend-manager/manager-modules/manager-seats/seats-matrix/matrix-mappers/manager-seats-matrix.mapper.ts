// RESPONSIBILITY: Pure domain-persistence row mappers for manager-seats-matrix (Rule 89).
// FLOW: repositories -> ManagerSeatsMatrixMapper -> domain models

import type {
  ManagerAllocationStatus,
  ManagerSeatMatrixItemDomain,
  ManagerSeatMatrixStatus,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type {
  AllocationRow,
  SeatMatrixRow,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

export class ManagerSeatsMatrixMapper {
  static mapSeatStatus(raw: string, isExpiring: boolean): ManagerSeatMatrixStatus {
    const upper = raw.toUpperCase();
    if (upper === 'BROKEN') return 'broken';
    if (upper === 'MAINTENANCE') return 'maintenance';
    if (upper === 'RESERVED') return 'reserved';
    if (isExpiring || upper === 'EXPIRING') return 'expiring';
    if (upper === 'OCCUPIED' || upper === 'ALLOCATED') return 'occupied';
    return 'free';
  }

  static mapAllocationStatus(raw: string): ManagerAllocationStatus {
    switch (raw.toUpperCase()) {
      case 'EXPIRED':
        return 'Expired';
      case 'SUSPENDED':
      case 'BLOCKED':
        return 'Suspended';
      default:
        return 'Active';
    }
  }

  static normalizeGender(raw: string | null | undefined): 'Male' | 'Female' | undefined {
    const val = (raw ?? '').trim().toLowerCase();
    if (val === 'female' || val === 'f') return 'Female';
    if (val === 'male' || val === 'm') return 'Male';
    return undefined;
  }

  static toSeatMatrixItem(row: SeatMatrixRow): ManagerSeatMatrixItemDomain {
    const studentGender = ManagerSeatsMatrixMapper.normalizeGender(row.student_gender);
    return {
      uuid: row.uuid,
      id: row.seat_code,
      status: ManagerSeatsMatrixMapper.mapSeatStatus(row.status, Boolean(row.is_expiring)),
      ...(row.student_name ? { student: row.student_name, studentName: row.student_name } : {}),
      ...(studentGender ? { studentGender } : {}),
      ...(row.smart_id ? { smartId: row.smart_id } : {}),
      ...(row.shift_name ? { shift: row.shift_name } : {}),
      ...(row.expiry_date ? { expiry: row.expiry_date } : {}),
      ...(row.zone_label ? { wing: row.zone_label } : {}),
      ...(typeof row.socket_available === 'boolean' ? { socketAvailable: row.socket_available } : {}),
      ...(row.maintenance_note ? { maintenanceNote: row.maintenance_note } : {}),
    };
  }

  static toAllocationRow(row: AllocationRow): ManagerSeatsAllocationRowDomain {
    return {
      id: row.id,
      studentName: row.student_name,
      smartId: row.smart_id ?? '',
      seatNo: row.seat_no,
      shift: row.shift_name,
      customSlots: '-',
      lockerNo: row.locker_no ?? '-',
      validFrom: row.valid_from,
      validTill: row.valid_till ?? '',
      daysLeft: row.days_left,
      status: ManagerSeatsMatrixMapper.mapAllocationStatus(row.member_status),
    };
  }
}
