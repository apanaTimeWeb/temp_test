// RESPONSIBILITY: Shared domain types and repository port interfaces for settings-library-configuration.
// FLOW: constants/dto/mappers/service/repository -> superadmin-settings-library-configuration-types.ts

export type LibraryConfigNotificationChannel = 'EMAIL' | 'SMS' | 'WHATSAPP';

export interface SuperadminLibraryConfigurationDefaultsRecord {
  readonly appName: string;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly logoUrl?: string | null;
  readonly logoFileName?: string | null;
  readonly gracePeriod: number;
  readonly penaltyPerDay: number;
  readonly enableLateFees: boolean;
  readonly daysBefore: number;
  readonly enableAutoSuspend: boolean;
  readonly enableAutoRestore: boolean;
  readonly upiId: string;
  readonly upiQrUrl?: string | null;
  readonly upiQrFileName?: string | null;
  readonly acceptCash: boolean;
  readonly acceptUpi: boolean;
  readonly acceptCard: boolean;
  readonly acceptBank: boolean;
  readonly notificationsEnabled?: boolean;
  readonly notificationChannel?: LibraryConfigNotificationChannel;
  readonly notificationSenderId?: string | null;
  readonly libraryName: string;
  readonly libraryTimezone: string;
  readonly libraryCurrency: string;
  readonly updatedAt: string;
}

export type SuperadminLibraryConfigurationDefaults = SuperadminLibraryConfigurationDefaultsRecord;

export interface LibraryConfigurationAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface LibraryConfigurationActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface NotificationReadinessResult {
  readonly connected: boolean;
  readonly activeProvidersCount: number;
  readonly channel: string;
}

export interface NotificationConnectionTestResponse {
  readonly success: true;
  readonly message: string;
  readonly data: NotificationReadinessResult & { readonly checkedAt: string };
  readonly requestId: string;
  readonly statusCode: number;
}

export interface LibraryConfigurationRepositoryPort {
  hasLiveDatabase(): boolean;
  getDefaultsAsync(): Promise<SuperadminLibraryConfigurationDefaultsRecord | null>;
  saveDefaultsAsync(
    defaults: SuperadminLibraryConfigurationDefaultsRecord,
    auditMeta?: LibraryConfigurationAuditMeta,
  ): Promise<SuperadminLibraryConfigurationDefaultsRecord>;
  checkNotificationReadinessAsync(): Promise<NotificationReadinessResult>;
}
