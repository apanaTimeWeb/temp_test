// RESPONSIBILITY: Pure domain-persistence mapper for manager-attendance-daily (Rule 89).
// FLOW: services -> ManagerAttendanceDailyMapper -> mapped output

export interface ManagerAttendanceDailyRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerAttendanceDailyMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
