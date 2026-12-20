// RESPONSIBILITY: Pure SQL-row to domain mapper for seat allocation history (Rule 89).
// FLOW: repository -> ManagerSeatsHistoryMapper -> ManagerSeatsHistoryRowDomain

import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type { ManagerSeatHistorySqlRow } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-types/manager-seats-history.types.js';

export class ManagerSeatsHistoryMapper {
  static toDomain(row: ManagerSeatHistorySqlRow): ManagerSeatsHistoryRowDomain {
    return {
      id: row.id,
      seatNo: row.seat_code,
      studentName: row.member_name,
      smartId: row.member_code ?? row.member_id.slice(0, 8).toUpperCase(),
      shift: row.shift_name,
      occupiedFrom: row.occupied_from,
      occupiedTill: row.occupied_till ?? 'Present',
      duration: row.duration_days ? `${String(row.duration_days)} days` : '-',
      reason: row.reason,
      status: row.status,
    };
  }
}
