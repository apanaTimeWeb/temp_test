// RESPONSIBILITY: Pure domain-persistence mapper for admin-accounting-daily-settlement (Rule 89).
// FLOW: services -> AdminAccountingDailySettlementMapper -> mapped output

export interface AdminAccountingDailySettlementRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class AdminAccountingDailySettlementMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
