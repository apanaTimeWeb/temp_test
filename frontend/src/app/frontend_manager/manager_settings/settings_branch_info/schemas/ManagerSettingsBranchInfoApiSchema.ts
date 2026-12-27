import { DEFAULT_BRANCH_CURRENCY } from '@/app/frontend_manager/manager_settings/settings_branch_info/constants/ManagerSettingsBranchInfoConstants';
import type { ManagerSettingsBranchInfoDraft } from '@/app/frontend_manager/manager_settings/settings_branch_info/schemas/ManagerSettingsBranchInfoSchema';
import { z } from 'zod';

const RawBranchInfoSchema = z.object({
  id: z.string().optional(),
  branchId: z.string().optional(),
  branchName: z.string().nullable().optional(),
  branchCode: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  libraryLogo: z.string().nullable().optional(),
  managerName: z.string().nullable().optional(),
  workingHours: z.string().nullable().optional(),
  timingLabel: z.string().nullable().optional(),
  weeklyHolidays: z.string().nullable().optional(),
  establishmentDate: z.string().nullable().optional(),
  libraryType: z.string().nullable().optional(),
  totalCapacity: z.union([z.number(), z.string()]).nullable().optional(),
  liveSeatsCount: z.union([z.number(), z.string()]).nullable().optional(),
  totalSeatingCapacity: z.union([z.number(), z.string()]).nullable().optional(),
  totalFloors: z.union([z.number(), z.string()]).nullable().optional(),
  shiftsCount: z.union([z.number(), z.string()]).nullable().optional(),
  liveShifts: z.array(z.object({
    id: z.string(),
    name: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    capacity: z.number().optional().default(0),
    active: z.boolean().optional().default(true),
  })).optional(),
  totalShifts: z.union([z.number(), z.string()]).nullable().optional(),
  timezone: z.string().nullable().optional(),
  currency: z.string().nullable().optional(),
  supportPhone: z.string().nullable().optional(),
  supportEmail: z.string().nullable().optional(),
  profileCreatedDate: z.string().nullable().optional(),
  lastUpdatedDate: z.string().nullable().optional(),
  wifiSsid: z.string().nullable().optional(),
  wifiPassword: z.string().nullable().optional(),
  hasWifiPassword: z.boolean().optional(),
  wifiSecurity: z.string().nullable().optional(),
  wifiFrequency: z.string().nullable().optional(),
  wifiInstructions: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
});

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
});

const ALLOWED_SEC = new Set(['WPA', 'WPA2', 'WPA3', 'WEP', 'nopass']);

export const ManagerSettingsBranchInfoApiResponseSchema = RawBranchInfoSchema.transform(
  (r): ManagerSettingsBranchInfoApiResult => {
    const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    const num = (v: unknown) => {
      if (typeof v === 'number' && Number.isFinite(v)) return v;
      if (typeof v === 'string' && /^\d+$/.test(v.trim())) return Number(v.trim());
      return null;
    };

    const capacityNum = num(r.totalCapacity);
    const liveSeatsNum = num(r.liveSeatsCount);
    const floorsNum = num(r.totalFloors);
    const shiftsNum = Array.isArray(r.liveShifts) && r.liveShifts.length > 0 ? r.liveShifts.length : num(r.shiftsCount);
    const sec = str(r.wifiSecurity);
    const wifiSecurity = ALLOWED_SEC.has(sec) ? (sec as ManagerSettingsBranchInfoDraft['wifiSecurity']) : undefined;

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
      ...(typeof r.weeklyHolidays === 'string' ? { weeklyHolidays: str(r.weeklyHolidays) } : {}),
      ...(typeof r.libraryLogo === 'string' ? { libraryLogo: str(r.libraryLogo) } : {}),
      ...(str(r.establishmentDate) ? { establishmentDate: str(r.establishmentDate) } : {}),
      ...(str(r.libraryType) ? { libraryType: str(r.libraryType) } : {}),
      ...(str(r.totalSeatingCapacity)
        ? { totalSeatingCapacity: str(r.totalSeatingCapacity) }
        : capacityNum !== null && capacityNum >= 0
          ? { totalSeatingCapacity: `${capacityNum} Seats` }
          : {}),
      ...(liveSeatsNum !== null && liveSeatsNum >= 0 ? { liveSeatsCount: liveSeatsNum } : {}),
      ...(typeof r.totalFloors === 'string' && str(r.totalFloors)
        ? { totalFloors: str(r.totalFloors) }
        : floorsNum !== null && floorsNum >= 0
          ? { totalFloors: `${floorsNum} ${floorsNum === 1 ? 'Floor' : 'Floors'}` }
          : {}),
      ...(str(r.totalShifts)
        ? { totalShifts: str(r.totalShifts) }
        : shiftsNum !== null && shiftsNum >= 0
          ? { totalShifts: `${shiftsNum} ${shiftsNum === 1 ? 'Shift' : 'Shifts'}` }
          : {}),
      ...(Array.isArray(r.liveShifts) ? { liveShifts: r.liveShifts } : {}),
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
      ...(str(r.status) ? { status: str(r.status) } : {}),
    };
  },
);
