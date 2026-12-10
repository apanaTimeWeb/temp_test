// RESPONSIBILITY: Pure domain-persistence mapper for manager-settings-security (Rule 89).
// FLOW: services -> ManagerSettingsSecurityMapper -> mapped output

export interface ManagerSettingsSecurityRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerSettingsSecurityMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
