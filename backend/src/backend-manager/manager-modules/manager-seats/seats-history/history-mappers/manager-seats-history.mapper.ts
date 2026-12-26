// RESPONSIBILITY: Pure SQL-row to domain mapper preserving 0 days and avoiding fabricated defaults (Rule 89).
// FLOW: repository -> ManagerSeatsHistoryMapper -> ManagerSeatsHistoryRowDomain

import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type { ManagerSeatHistorySqlRow } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-types/manager-seats-history.types.js';

export class ManagerSeatsHistoryMapper {
  static toDomain(row: ManagerSeatHistorySqlRow): ManagerSeatsHistoryRowDomain {
    const hasDuration = row.duration_days !== null && row.duration_days !== undefined && Number.isFinite(Number(row.duration_days));
    return {
      id: row.id,
      seatNo: row.seat_code?.trim() ?? '',
      studentName: row.member_name?.trim() ?? '',
      smartId: row.member_code?.trim() ?? '',
      shift: row.shift_name?.trim() ?? '',
      occupiedFrom: row.occupied_from,
      occupiedTill: row.occupied_till ?? '',
      duration: hasDuration ? `${String(Math.max(0, Math.trunc(Number(row.duration_days))))} days` : '',
      reason: row.reason,
      status: row.status,
      ...(row.member_deleted ? { isDeleted: true } : {}),
      ...(row.member_transferred ? { isTransferred: true } : {}),
    };
  }
}
