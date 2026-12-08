// RESPONSIBILITY: Pure domain-persistence mapper for manager-members-directory (Rule 89).
// FLOW: Repository Entity <-> Mapper <-> Domain Model

export interface ManagerMembersDirectoryRecord {
  readonly id?: string;
  readonly gymId?: string;
  readonly gym_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerMembersDirectoryMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
