// RESPONSIBILITY: Pure domain-persistence mapper for manager-attendance-qr-scanner (Rule 89).
// FLOW: Repository Entity <-> Mapper <-> Domain Model

export interface ManagerAttendanceQrScannerRecord {
  readonly id?: string;
  readonly libraryId?: string;
  readonly library_id?: string;
  readonly [key: string]: unknown;
}

export class ManagerAttendanceQrScannerMapper {
  static toDomain<T extends Record<string, unknown>>(entity: T): T {
    return { ...entity };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
