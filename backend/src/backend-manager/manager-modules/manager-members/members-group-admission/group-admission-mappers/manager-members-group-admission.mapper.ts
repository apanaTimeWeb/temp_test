// RESPONSIBILITY: Pure domain-persistence mapper for manager-members-group-admission (Rule 89).
// FLOW: services -> ManagerMembersGroupAdmissionMapper -> mapped output

export interface ManagerMembersGroupAdmissionRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerMembersGroupAdmissionMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
