// RESPONSIBILITY: Pure SQL-row to domain mapper preserving 0 days and avoiding fabricated defaults (Rule 89).
// FLOW: repository -> ManagerSeatsHistoryMapper -> ManagerSeatsHistoryRowDomain

import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type { ManagerSeatHistorySqlRow } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-types/manager-seats-history.types.js';

export class ManagerSeatsHistoryMapper {
  static toDomain(row: ManagerSeatHistorySqlRow): ManagerSeatsHistoryRowDomain {
    const fromIso = /^\d{4}-\d{2}-\d{2}/.test(row.occupied_from ?? '') ? row.occupied_from.slice(0, 10) : '';
    const tillIso = /^\d{4}-\d{2}-\d{2}/.test(row.occupied_till ?? '') ? (row.occupied_till ?? '').slice(0, 10) : '';
    const isInverted = Boolean(fromIso && tillIso && tillIso < fromIso);
    let durationDays: number | null = null;
    if (!isInverted && fromIso && tillIso) {
      const fromMs = Date.parse(`${fromIso}T00:00:00Z`);
      const tillMs = Date.parse(`${tillIso}T00:00:00Z`);
      if (Number.isFinite(fromMs) && Number.isFinite(tillMs) && tillMs >= fromMs) {
        durationDays = Math.max(0, Math.round((tillMs - fromMs) / 86_400_000));
      }
    } else if (
      !isInverted &&
      row.duration_days !== null &&
      row.duration_days !== undefined &&
      Number.isFinite(Number(row.duration_days))
    ) {
      durationDays = Math.max(0, Math.trunc(Number(row.duration_days)));
    }
    return {
      id: row.id,
      seatNo: row.seat_code?.trim() ?? '',
      studentName: row.member_name?.trim() ?? '',
      smartId: row.member_code?.trim() ?? '',
      shift: row.shift_name?.trim() ?? '',
      occupiedFrom: row.occupied_from,
      occupiedTill: row.occupied_till ?? '',
      duration: durationDays !== null ? `${String(durationDays)} days` : '',
      durationDays,
      reason: row.reason,
      status: row.status,
      ...(isInverted ? { isInverted: true } : {}),
      ...(row.member_deleted ? { isDeleted: true } : {}),
      ...(row.member_transferred ? { isTransferred: true } : {}),
    };
  }
}
