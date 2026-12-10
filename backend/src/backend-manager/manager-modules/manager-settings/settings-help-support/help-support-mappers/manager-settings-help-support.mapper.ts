// RESPONSIBILITY: Pure domain-persistence mapper for manager-settings-help-support (Rule 89).
// FLOW: services -> ManagerSettingsHelpSupportMapper -> mapped output

export interface ManagerSettingsHelpSupportRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerSettingsHelpSupportMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
