import { DEFAULT_BRANCH_CURRENCY } from '@/app/frontend_manager/manager_settings/settings_branch_info/constants/ManagerSettingsBranchInfoConstants';
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { z } from 'zod';

const RawBranchInfoSchema = z.object({}).passthrough();

export type ManagerSettingsBranchInfoApiResult = Partial<ManagerSettingsBranchInfoDraft> & {
  branchId?: string;
  hasWifiPassword?: boolean;
};

export const ManagerSettingsBranchInfoWifiCredentialsSchema = z.object({
  branchId: z.string().optional(),
  wifiSsid: z.string().nullable().optional(),
  wifiPassword: z.string().nullable().optional(),
  wifiSecurity: z.string().nullable().optional(),
  wifiFrequency: z.string().nullable().optional(),
  wifiInstructions: z.string().nullable().optional(),
}).passthrough();

export const ManagerSettingsBranchInfoApiResponseSchema = RawBranchInfoSchema.transform(
  (raw): ManagerSettingsBranchInfoApiResult => {
    const r = raw as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    const num = (v: unknown) => {
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string' && /^\d+$/.test(v.trim())) return Number(v.trim());
      return null;
    };

    const capacityNum = num(r.totalCapacity);
    const floorsNum = num(r.totalFloors);
    const shiftsNum = num(r.shiftsCount);
    const sec = str(r.wifiSecurity);
    const wifiSecurity = sec === 'WPA' || sec === 'WEP' || sec === 'nopass' ? sec : undefined;

    return {
      ...(str(r.branchId) ? { branchId: str(r.branchId) } : {}),
      ...(str(r.branchName) ? { branchName: str(r.branchName) } : {}),
      ...(str(r.branchCode) ? { branchCode: str(r.branchCode) } : {}),
      ...(str(r.address) ? { address: str(r.address) } : {}),
      ...(str(r.phone) ? { phone: str(r.phone) } : {}),
      ...(str(r.email) ? { email: str(r.email) } : {}),
      ...(str(r.managerName) ? { managerName: str(r.managerName) } : {}),
      ...(str(r.workingHours) || str(r.timingLabel)
        ? { workingHours: str(r.workingHours) || str(r.timingLabel) }
        : {}),
      ...(typeof r.libraryLogo === 'string' ? { libraryLogo: str(r.libraryLogo) } : {}),
      ...(str(r.establishmentDate) ? { establishmentDate: str(r.establishmentDate) } : {}),
      ...(str(r.libraryType) ? { libraryType: str(r.libraryType) } : {}),
      ...(str(r.totalSeatingCapacity)
        ? { totalSeatingCapacity: str(r.totalSeatingCapacity) }
        : capacityNum !== null && capacityNum > 0
          ? { totalSeatingCapacity: `${capacityNum} Seats` }
          : {}),
      ...(typeof r.totalFloors === 'string' && str(r.totalFloors)
        ? { totalFloors: str(r.totalFloors) }
        : floorsNum !== null && floorsNum > 0
          ? { totalFloors: `${floorsNum} ${floorsNum === 1 ? 'Floor' : 'Floors'}` }
          : {}),
      ...(str(r.totalShifts)
        ? { totalShifts: str(r.totalShifts) }
        : shiftsNum !== null && shiftsNum > 0
          ? { totalShifts: `${shiftsNum} ${shiftsNum === 1 ? 'Shift' : 'Shifts'}` }
          : {}),
      ...(str(r.timezone) ? { timezone: str(r.timezone) } : { timezone: 'Asia/Kolkata (IST)' }),
      ...(str(r.currency) ? { currency: str(r.currency) } : { currency: DEFAULT_BRANCH_CURRENCY }),
      ...(str(r.supportPhone) ? { supportPhone: str(r.supportPhone) } : {}),
      ...(str(r.supportEmail) ? { supportEmail: str(r.supportEmail) } : {}),
      ...(str(r.profileCreatedDate) ? { profileCreatedDate: str(r.profileCreatedDate) } : {}),
      ...(str(r.lastUpdatedDate) ? { lastUpdatedDate: str(r.lastUpdatedDate) } : {}),
      ...(str(r.wifiSsid) ? { wifiSsid: str(r.wifiSsid) } : {}),
      ...(typeof r.wifiPassword === 'string' ? { wifiPassword: str(r.wifiPassword) } : {}),
      ...(typeof r.hasWifiPassword === 'boolean' ? { hasWifiPassword: r.hasWifiPassword } : {}),
      ...(wifiSecurity ? { wifiSecurity } : {}),
      ...(str(r.wifiFrequency) ? { wifiFrequency: str(r.wifiFrequency) } : {}),
      ...(str(r.wifiInstructions) ? { wifiInstructions: str(r.wifiInstructions) } : {}),
    };
  },
);
