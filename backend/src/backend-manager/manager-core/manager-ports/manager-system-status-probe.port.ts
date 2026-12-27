// RESPONSIBILITY: Core DI port for runtime Redis/outbox worker health probe (eliminates core -> feature import inversion).
// FLOW: ManagerCoreModule -> MANAGER_SYSTEM_STATUS_PROBE -> ManagerSettingsHelpSupportService

export const MANAGER_SYSTEM_STATUS_PROBE = Symbol('MANAGER_SYSTEM_STATUS_PROBE');

export interface ManagerSystemStatusProbePort {
  check(): Promise<{ readonly redis: boolean; readonly outboxWorkersActive: boolean }>;
}
