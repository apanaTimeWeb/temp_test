// RESPONSIBILITY: Pure domain-persistence mapper for manager-dashboard-reports (Rule 89).
// FLOW: services -> ManagerDashboardReportsMapper -> mapped output

export interface ManagerDashboardReportsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerDashboardReportsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
