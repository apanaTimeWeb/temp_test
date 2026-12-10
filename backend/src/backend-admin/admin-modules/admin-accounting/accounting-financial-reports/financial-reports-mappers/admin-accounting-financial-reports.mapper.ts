// RESPONSIBILITY: Pure domain-persistence mapper for admin-accounting-financial-reports (Rule 89).
// FLOW: services -> AdminAccountingFinancialReportsMapper -> mapped output

export interface AdminAccountingFinancialReportsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class AdminAccountingFinancialReportsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
