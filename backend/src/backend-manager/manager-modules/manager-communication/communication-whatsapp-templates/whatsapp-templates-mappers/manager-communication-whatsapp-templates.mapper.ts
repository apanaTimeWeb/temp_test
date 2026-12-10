// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-whatsapp-templates (Rule 89).
// FLOW: services -> ManagerCommunicationWhatsappTemplatesMapper -> mapped output

export interface ManagerCommunicationWhatsappTemplatesRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerCommunicationWhatsappTemplatesMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
