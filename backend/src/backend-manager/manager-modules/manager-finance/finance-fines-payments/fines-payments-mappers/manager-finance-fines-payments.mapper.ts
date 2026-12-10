// RESPONSIBILITY: Pure domain-persistence mapper for manager-finance-fines-payments (Rule 89).
// FLOW: services -> ManagerFinanceFinesPaymentsMapper -> mapped output

export interface ManagerFinanceFinesPaymentsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerFinanceFinesPaymentsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
