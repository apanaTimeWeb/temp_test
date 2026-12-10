// RESPONSIBILITY: Pure domain-persistence mapper for manager-accounting-daily-settlement (Rule 89).
// FLOW: services -> ManagerAccountingDailySettlementMapper -> mapped output

export interface ManagerAccountingDailySettlementRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerAccountingDailySettlementMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
