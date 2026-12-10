// RESPONSIBILITY: Pure domain-persistence mapper for manager-finance-collect-fee (Rule 89).
// FLOW: services -> ManagerFinanceCollectFeeMapper -> mapped output

export interface ManagerFinanceCollectFeeRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerFinanceCollectFeeMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
