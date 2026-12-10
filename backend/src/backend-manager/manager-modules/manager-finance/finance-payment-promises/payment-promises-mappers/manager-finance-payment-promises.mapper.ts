// RESPONSIBILITY: Pure domain-persistence mapper for manager-finance-payment-promises (Rule 89).
// FLOW: services -> ManagerFinancePaymentPromisesMapper -> mapped output

export interface ManagerFinancePaymentPromisesRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerFinancePaymentPromisesMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
