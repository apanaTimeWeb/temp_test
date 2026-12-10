// RESPONSIBILITY: Pure domain-persistence mapper for manager-finance-trust-scores (Rule 89).
// FLOW: services -> ManagerFinanceTrustScoresMapper -> mapped output

export interface ManagerFinanceTrustScoresRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerFinanceTrustScoresMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
