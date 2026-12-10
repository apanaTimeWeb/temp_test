// RESPONSIBILITY: Pure domain-persistence mapper for manager-communication-notification-center (Rule 89).
// FLOW: services -> ManagerCommunicationNotificationCenterMapper -> mapped output

export interface ManagerCommunicationNotificationCenterRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerCommunicationNotificationCenterMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
