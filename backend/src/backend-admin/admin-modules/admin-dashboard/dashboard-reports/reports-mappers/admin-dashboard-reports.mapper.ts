// RESPONSIBILITY: Pure domain-persistence mapper for admin-dashboard-reports (Rule 89).
// FLOW: services -> AdminDashboardReportsMapper -> mapped output

export interface AdminDashboardReportsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class AdminDashboardReportsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
