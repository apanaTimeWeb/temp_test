// RESPONSIBILITY: Pure domain-persistence mapper for manager-finance-security-deposits (Rule 89).
// FLOW: services -> ManagerFinanceSecurityDepositsMapper -> mapped output

export interface ManagerFinanceSecurityDepositsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerFinanceSecurityDepositsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
