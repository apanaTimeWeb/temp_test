// RESPONSIBILITY: Pure domain-persistence mapper for manager-assets-register (Rule 89).
// FLOW: services -> ManagerAssetsRegisterMapper -> mapped output

export interface ManagerAssetsRegisterRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerAssetsRegisterMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
