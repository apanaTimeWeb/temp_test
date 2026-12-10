// RESPONSIBILITY: Pure domain-persistence mapper for manager-finance-subscriptions (Rule 89).
// FLOW: services -> ManagerFinanceSubscriptionsMapper -> mapped output

export interface ManagerFinanceSubscriptionsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerFinanceSubscriptionsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
