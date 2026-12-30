import { StatusCodes } from 'http-status-codes';

export const ADMIN_COUPONS_STATUS_VALUES = ['Active', 'Expired', 'Exhausted', 'Disabled'] as const;

export const ADMIN_COUPONS_UNKNOWN_STATUS = 'Unknown' as const;

export const ADMIN_MEMBERS_COUPONS_HTTP_STATUS = {
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_MEMBERS_COUPONS_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
export const ADMIN_MEMBERS_COUPONS_SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const;

export const ADMIN_COUPONS_EMPTY_FORM = {
  code: '',
  discount: '',
  type: 'Flat' as const,
  maxUses: '',
  validFrom: '',
  expiry: '',
  branchApplicability: 'All Branches',
};

export const ADMIN_COUPONS_MESSAGES = {
  loadError: 'Unable to load coupons. Please retry.',
  mutationBlocked: 'Coupon mutations require a verified API contract; no local success was fabricated.',
} as const;
