import { z } from 'zod';

export const managerBranchInfoShiftSchema = z.object({
  id: z.string(),
  name: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  capacity: z.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

export type ManagerSettingsBranchInfoShift = z.infer<typeof managerBranchInfoShiftSchema>;

/** Local draft validation aligned with live PG/DTO column widths and zero fake credential defaults. */
export const managerBranchInfoDraftSchema = z.object({
  branchName: z.string().trim().min(1).max(120),
  branchCode: z.string().trim().min(1).max(40),
  address: z.string().trim().min(1).max(300),
  phone: z.string().trim().min(7).max(32),
  email: z.string().trim().email().max(254),
  managerName: z.string().trim().min(1).max(120),
  workingHours: z.string().trim().min(1).max(120),
  weeklyHolidays: z.string().trim().max(120).optional().default(''),
  libraryLogo: z.string().trim().max(500).optional().default(''),
  establishmentDate: z.string().trim().min(1).max(50),
  libraryType: z.string().trim().min(1).max(50),
  totalSeatingCapacity: z.union([z.number().int().min(0), z.string().trim().min(1).max(30)]),
  liveSeatsCount: z.number().int().min(0).nullable().optional(),
  totalFloors: z.union([z.number().int().min(0), z.string().trim().min(1).max(40)]),
  totalShifts: z.union([z.number().int().min(0), z.string().trim().min(1).max(60)]),
  liveShifts: z.array(managerBranchInfoShiftSchema).optional().default([]),
  timezone: z.string().trim().min(1).max(50),
  currency: z.string().trim().min(1).max(30),
  supportPhone: z.string().trim().max(32).default(''),
  supportEmail: z.union([z.literal(''), z.string().trim().email().max(254)]).default(''),
  profileCreatedDate: z.string().trim().min(1).max(50),
  lastUpdatedDate: z.string().trim().min(1).max(50),
  status: z.string().trim().max(32).optional(),
  // Student Wi-Fi Connect Configuration (no fabricated credential defaults)
  wifiSsid: z.string().trim().max(120).default(''),
  wifiPassword: z.string().trim().max(120).default(''),
  wifiSecurity: z.enum(['WPA', 'WPA2', 'WPA3', 'WEP', 'nopass']).default('WPA'),
  wifiFrequency: z.string().trim().max(80).default(''),
  wifiInstructions: z.string().trim().max(500).default(''),
});

export type ManagerSettingsBranchInfoDraft = z.infer<typeof managerBranchInfoDraftSchema>;
