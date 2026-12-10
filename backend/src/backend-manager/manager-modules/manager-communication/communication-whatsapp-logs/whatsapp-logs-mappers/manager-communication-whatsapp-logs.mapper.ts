// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-whatsapp-logs (Rule 89).
// FLOW: services -> ManagerCommunicationWhatsappLogsMapper -> mapped output

export interface ManagerCommunicationWhatsappLogsRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerCommunicationWhatsappLogsMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
