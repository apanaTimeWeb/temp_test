import { StatusCodes } from 'http-status-codes';

import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_shifts/shifts_management/types/AdminShiftsManagementTypes';

export const ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_SHIFTS_MANAGEMENT_HTTP_STATUS = {
  OK: StatusCodes.OK,
  CREATED: StatusCodes.CREATED,
  BAD_REQUEST: StatusCodes.BAD_REQUEST,
  UNAUTHORIZED: StatusCodes.UNAUTHORIZED,
  FORBIDDEN: StatusCodes.FORBIDDEN,
  NOT_FOUND: StatusCodes.NOT_FOUND,
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
  CONFLICT: StatusCodes.CONFLICT,
  UNPROCESSABLE_ENTITY: StatusCodes.UNPROCESSABLE_ENTITY,
  TOO_MANY_REQUESTS: StatusCodes.TOO_MANY_REQUESTS,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
} as const;

export const ADMIN_SHIFTS_MANAGEMENT_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;

export const ADMIN_SHIFTS_MANAGEMENT_SKELETON_CARDS = [
  'card-1',
  'card-2',
  'card-3',
  'card-4',
  'card-5',
  'card-6',
] as const;

export const LIBRARY_PRICING_STORAGE_KEY = 'LIBRARY_OS_PRICING_CONFIG_V1';

export const DEFAULT_LIBRARY_PRICING_CONFIG: LibraryPricingConfig = {
  shifts: [
    { id: 'Morning', name: 'Morning Shift', startTime: '06:00 AM', endTime: '02:00 PM', monthlyPrice: 700, hours: '06:00 AM – 02:00 PM', badge: '8 Hrs' },
    { id: 'Afternoon', name: 'Afternoon Shift', startTime: '11:00 AM', endTime: '04:00 PM', monthlyPrice: 600, hours: '11:00 AM – 04:00 PM', badge: '5 Hrs' },
    { id: 'Evening', name: 'Evening Shift', startTime: '02:00 PM', endTime: '10:00 PM', monthlyPrice: 700, hours: '02:00 PM – 10:00 PM', badge: '8 Hrs' },
    { id: 'Night', name: 'Night Shift', startTime: '10:00 PM', endTime: '06:00 AM', monthlyPrice: 600, hours: '10:00 PM – 06:00 AM', badge: '8 Hrs' },
    { id: 'Full Day', name: 'Full Day Access', startTime: '06:00 AM', endTime: '10:00 PM', monthlyPrice: 1500, hours: '06:00 AM – 10:00 PM', badge: '16 Hrs' },
  ],
  durationTiers: [
    { id: '1_month', name: '1 Month (Monthly)', months: 1, discountPercent: 0 },
    { id: '3_months', name: '3 Months (Quarterly)', months: 3, discountPercent: 10 },
    { id: '6_months', name: '6 Months (Half-Yearly)', months: 6, discountPercent: 15 },
    { id: '12_months', name: '1 Year (Annual)', months: 12, discountPercent: 20 },
  ],
  lockerMonthlyFee: 200,
  reservedSeatMonthlyFee: 200,
  multiShiftDiscountPercent: 10,
  defaultRegistrationFee: 200,
  defaultSecurityDeposit: 500,
};
