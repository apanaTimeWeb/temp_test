// RESPONSIBILITY: Pure domain-persistence mapper for manager-members-id-card-generator (Rule 89).
// FLOW: services -> ManagerMembersIdCardGeneratorMapper -> mapped output

export interface ManagerMembersIdCardGeneratorRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerMembersIdCardGeneratorMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
