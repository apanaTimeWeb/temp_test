// RESPONSIBILITY: Pure domain-persistence mapper for manager-settings-branch-info (Rule 89).
// FLOW: services -> ManagerSettingsBranchInfoMapper -> mapped output

export interface ManagerSettingsBranchInfoRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerSettingsBranchInfoMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
