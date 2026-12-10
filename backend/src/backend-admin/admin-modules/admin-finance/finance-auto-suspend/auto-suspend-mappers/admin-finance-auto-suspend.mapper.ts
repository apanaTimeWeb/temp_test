// RESPONSIBILITY: Pure domain-persistence mapper for admin-finance-auto-suspend (Rule 89).
// FLOW: services -> AdminFinanceAutoSuspendMapper -> mapped output

export interface AdminFinanceAutoSuspendRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class AdminFinanceAutoSuspendMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
