import { StatusCodes } from 'http-status-codes';

export const ADMIN_BLACKLIST_STATUS_VALUES = ['Blacklisted'] as const;

export const ADMIN_MEMBERS_BLACKLIST_HTTP_STATUS = {
  REQUEST_TIMEOUT: StatusCodes.REQUEST_TIMEOUT,
  INTERNAL_SERVER_ERROR: StatusCodes.INTERNAL_SERVER_ERROR,
  GATEWAY_TIMEOUT: StatusCodes.GATEWAY_TIMEOUT,
} as const;

export const ADMIN_MEMBERS_BLACKLIST_SKELETON_KPIS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
export const ADMIN_MEMBERS_BLACKLIST_SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const;

export const ADMIN_BLACKLIST_EMPTY_FORM = {
  name: '',
  phone: '',
  memberId: '',
  reason: '',
  previousSeat: '',
  category: 'THEFT_STOLEN_PROPERTY' as const,
  banScope: 'BRANCH_SPECIFIC' as const,
  banDuration: 'PERMANENT' as const,
  banValidUntil: '',
  incidentDate: '',
  revokeSeat: true,
  revokeLocker: true,
  blockBiometric: true,
  confiscateDeposit: false,
  incidentLocation: '',
  firRefNo: '',
} as const;
