// RESPONSIBILITY: Pure domain-persistence mapper for admin-finance-referrals (Rule 89).
// FLOW: services -> AdminFinanceReferralsMapper -> mapped output

export interface AdminFinanceReferralsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class AdminFinanceReferralsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
