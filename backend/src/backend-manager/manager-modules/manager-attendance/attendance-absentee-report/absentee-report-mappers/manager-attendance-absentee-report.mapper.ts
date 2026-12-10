// RESPONSIBILITY: Pure domain-persistence mapper for manager-attendance-absentee-report (Rule 89).
// FLOW: services -> ManagerAttendanceAbsenteeReportMapper -> mapped output

export interface ManagerAttendanceAbsenteeReportRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerAttendanceAbsenteeReportMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
