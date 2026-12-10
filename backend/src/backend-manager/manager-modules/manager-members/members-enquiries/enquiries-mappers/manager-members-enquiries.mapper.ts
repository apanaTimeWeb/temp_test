// RESPONSIBILITY: Pure domain-persistence mapper for manager-members-enquiries (Rule 89).
// FLOW: services -> ManagerMembersEnquiriesMapper -> mapped output

export interface ManagerMembersEnquiriesRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerMembersEnquiriesMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
