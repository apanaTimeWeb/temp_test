// RESPONSIBILITY: Pure domain-persistence mapper for manager-dashboard-overview (Rule 89).
// FLOW: services -> ManagerDashboardOverviewMapper -> mapped output

export interface ManagerDashboardOverviewRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerDashboardOverviewMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
