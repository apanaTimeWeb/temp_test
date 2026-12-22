// RESPONSIBILITY: Leaf-local object envelope unwrapping, session scope reader, and form mappers (Strict WET).
import { getCurrentUser } from '@/lib/auth';
import type { LibraryConfigQueryScope } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/api/superadmin_settings_general_settings_library_configuration.query_keys';
import { INITIAL_LIBRARY_CONFIGURATION_VALUES } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/constants/SuperadminSettingsGeneralSettingsLibraryConfigurationStaticConstants';
import type { SuperadminLibraryConfigurationRecordDto, SuperadminSystemSettingsFormValues } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/schemas/SuperadminSettingsGeneralSettingsLibraryConfigurationSchema';

export function readLibraryConfigScope(): LibraryConfigQueryScope {
  const user = getCurrentUser('superadmin');
  return {
    userId: typeof user?.userId === 'string' ? user.userId : typeof user?.id === 'string' ? user.id : undefined,
    tenantId: typeof user?.tenantId === 'string' ? user.tenantId : undefined,
    branchId: typeof user?.branchId === 'string' ? user.branchId : null,
  };
}

export function extractLibraryConfigObject(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  if (root.data && typeof root.data === 'object' && !Array.isArray(root.data)) {
    const inner = root.data as Record<string, unknown>;
    if (inner.data && typeof inner.data === 'object' && !Array.isArray(inner.data)) return inner.data as Record<string, unknown>;
    return inner;
  }
  return root;
}

export function readLibraryConfigCssToken(token: string): string {
  return typeof window === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(token).trim();
}

export function toLibraryConfigFormValues(record: SuperadminLibraryConfigurationRecordDto): SuperadminSystemSettingsFormValues {
  return {
    ...INITIAL_LIBRARY_CONFIGURATION_VALUES,
    ...record,
    logoUrl: record.logoUrl ?? null,
    logoFileName: record.logoFileName ?? null,
    upiQrUrl: record.upiQrUrl ?? null,
    upiQrFileName: record.upiQrFileName ?? null,
    notificationsEnabled: record.notificationsEnabled ?? true,
    notificationChannel: record.notificationChannel ?? 'EMAIL',
    notificationSenderId: record.notificationSenderId ?? '',
  };
}

export function buildLibraryConfigUpdatePayload(data: SuperadminSystemSettingsFormValues): SuperadminSystemSettingsFormValues {
  return {
    appName: data.appName, primaryColor: data.primaryColor, secondaryColor: data.secondaryColor,
    logoUrl: data.logoUrl ?? null, logoFileName: data.logoFileName ?? null,
    gracePeriod: data.gracePeriod, penaltyPerDay: data.penaltyPerDay, enableLateFees: data.enableLateFees,
    daysBefore: data.daysBefore, enableAutoSuspend: data.enableAutoSuspend, enableAutoRestore: data.enableAutoRestore,
    upiId: data.upiId, upiQrUrl: data.upiQrUrl ?? null, upiQrFileName: data.upiQrFileName ?? null,
    acceptCash: data.acceptCash, acceptUpi: data.acceptUpi, acceptCard: data.acceptCard, acceptBank: data.acceptBank,
    notificationsEnabled: data.notificationsEnabled ?? true, notificationChannel: data.notificationChannel ?? 'EMAIL',
    notificationSenderId: data.notificationSenderId ?? null,
    libraryName: data.libraryName, libraryTimezone: data.libraryTimezone, libraryCurrency: data.libraryCurrency,
  };
}
