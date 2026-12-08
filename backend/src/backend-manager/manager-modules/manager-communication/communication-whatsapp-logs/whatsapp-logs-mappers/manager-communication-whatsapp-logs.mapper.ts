// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-whatsapp-logs (Rule 89).
// FLOW: Repository Entity <-> Mapper <-> Domain Model

export interface ManagerCommunicationWhatsappLogsRecord {
  readonly id?: string;
  readonly gymId?: string;
  readonly gym_id?: string;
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
