// RESPONSIBILITY: Pure domain-persistence mapper for manager-seats-history (Rule 89).
// FLOW: services -> ManagerSeatsHistoryMapper -> mapped output

export interface ManagerSeatsHistoryRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerSeatsHistoryMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
