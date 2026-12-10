// RESPONSIBILITY: Pure domain-persistence mapper for manager-lockers-management (Rule 89).
// FLOW: services -> ManagerLockersManagementMapper -> mapped output

export interface ManagerLockersManagementRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerLockersManagementMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
