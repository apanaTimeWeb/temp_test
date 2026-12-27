// RESPONSIBILITY: Pure row-to-domain mapper for manager-settings-branch-info (Rule 89).
// FLOW: ManagerSettingsBranchInfoRepository -> ManagerSettingsBranchInfoMapper -> domain object

import type {
  ManagerBranchInfoDomain,
  ManagerBranchInfoShiftItem,
  ManagerBranchInfoWifiCredentialsDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import type { ManagerBranchInfoRow } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-types/manager-settings-branch-info.types.js';

export class ManagerSettingsBranchInfoMapper {
  static toDomain(row: ManagerBranchInfoRow, liveShifts?: ManagerBranchInfoShiftItem[]): ManagerBranchInfoDomain {
    const hasWifiPassword = Boolean(row.wifiPassword && row.wifiPassword.trim().length > 0);
    const liveSeatsCount =
      row.liveSeatsCount === null || row.liveSeatsCount === undefined ? null : Number(row.liveSeatsCount);
    const effectiveShiftsCount =
      liveShifts && liveShifts.length > 0 ? liveShifts.length : (row.shiftsCount ?? null);
    return {
      id: row.id,
      branchId: row.branchId,
      branchName: row.branchName,
      branchCode: row.branchCode,
      city: row.city,
      address: row.address ?? null,
      phone: row.phone ?? null,
      email: row.email ?? null,
      libraryLogo: row.libraryLogo ?? null,
      managerName: row.managerName ?? '',
      timingLabel: row.timingLabel ?? null,
      workingHours: row.workingHours ?? null,
      weeklyHolidays: row.weeklyHolidays ?? null,
      totalCapacity: Number(row.totalCapacity ?? 0),
      liveSeatsCount,
      totalFloors: Number(row.totalFloors ?? 0),
      shiftsCount: effectiveShiftsCount,
      ...(liveShifts ? { liveShifts } : {}),
      establishmentDate: row.establishmentDate ?? null,
      profileCreatedDate: row.profileCreatedDate ?? null,
      lastUpdatedDate: row.lastUpdatedDate ?? null,
      timezone: row.timezone ?? null,
      libraryType: row.libraryType ?? null,
      supportPhone: row.supportPhone ?? null,
      supportEmail: row.supportEmail ?? null,
      wifiSsid: row.wifiSsid ?? null,
      wifiPassword: null,
      hasWifiPassword,
      wifiSecurity: row.wifiSecurity ?? null,
      wifiFrequency: row.wifiFrequency ?? null,
      wifiInstructions: row.wifiInstructions ?? null,
      status: row.status,
    };
  }

  static toWifiCredentials(row: Pick<ManagerBranchInfoRow, 'branchId' | 'wifiSsid' | 'wifiPassword' | 'wifiSecurity' | 'wifiFrequency' | 'wifiInstructions'>): ManagerBranchInfoWifiCredentialsDomain {
    return {
      branchId: row.branchId,
      wifiSsid: row.wifiSsid ?? null,
      wifiPassword: row.wifiPassword ?? null,
      wifiSecurity: row.wifiSecurity ?? null,
      wifiFrequency: row.wifiFrequency ?? null,
      wifiInstructions: row.wifiInstructions ?? null,
    };
  }
}
