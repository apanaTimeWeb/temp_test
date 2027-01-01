import { MANAGER_MEMBERS_DIRECTORY_API } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import {
  ManagerMembersDirectoryApiItemSchema,
  ManagerMembersDirectoryExportCsvApiSchema,
  ManagerMembersDirectoryListApiSchema,
} from '@/app/frontend_manager/manager_members/members_directory/schemas/ManagerMembersDirectoryApiSchema';
import type {
  ManagerMembersDirectoryBackendStatus,
  ManagerMembersDirectoryExportCsvResult,
  ManagerMembersDirectoryGraduatePayload,
  ManagerMembersDirectoryProfileUpdatePayload,
  ManagerMembersDirectoryQueryParams,
  ManagerMembersDirectoryStatusOptions,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';

function buildDirectoryQueryString(params?: ManagerMembersDirectoryQueryParams): string {
  if (!params) return '';
  const search = new URLSearchParams();
  if (params.search) search.set('search', params.search);
  if (params.status) search.set('status', params.status);
  if (params.plan) search.set('plan', params.plan);
  if (params.shift) search.set('shift', params.shift);
  if (params.gender) search.set('gender', params.gender);
  if (params.expiringWithinDays !== undefined) search.set('expiringWithinDays', String(params.expiringWithinDays));
  if (params.joinDateFrom) search.set('joinDateFrom', params.joinDateFrom);
  if (params.joinDateTo) search.set('joinDateTo', params.joinDateTo);
  if (params.page !== undefined) search.set('page', String(params.page));
  if (params.limit !== undefined) search.set('limit', String(params.limit));
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from members directory service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
}

/** Fetches the live branch members directory list and validates the boundary payload with Zod. */
export async function fetchManagerMembersDirectory(
  params?: ManagerMembersDirectoryQueryParams,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(`${MANAGER_MEMBERS_DIRECTORY_API.LIST}${buildDirectoryQueryString(params)}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerMembersDirectoryListApiSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

/** Fetches a single member profile detail by ID and validates the response with Zod. */
export async function fetchManagerMemberById(id: string): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_DIRECTORY_API.DETAIL(id), { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersDirectoryApiItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

/** Updates a member profile with a mandatory caller-managed Idempotency-Key. */
export async function updateManagerMemberProfile(
  id: string,
  body: ManagerMembersDirectoryProfileUpdatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_DIRECTORY_API.DETAIL(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerMembersDirectoryApiItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

/** Updates a member status (e.g. ACTIVE, ON_LEAVE, SUSPENDED) with a mandatory Idempotency-Key. */
export async function updateManagerMemberStatus(
  id: string,
  status: ManagerMembersDirectoryBackendStatus,
  idempotencyKey: string,
  options?: ManagerMembersDirectoryStatusOptions,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_DIRECTORY_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status, ...options }),
  });
  if (!res.success) return res;
  const parsed = ManagerMembersDirectoryApiItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

/** Graduates a member into the PostgreSQL alumni directory with a mandatory Idempotency-Key. */
export async function graduateManagerMember(
  id: string,
  body: ManagerMembersDirectoryGraduatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_DIRECTORY_API.GRADUATE(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerMembersDirectoryApiItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

/** Requests a filtered CSV export from the live backend directory export endpoint. */
export async function exportManagerMembersDirectoryReport(
  params?: ManagerMembersDirectoryQueryParams,
): Promise<ApiResponse<ManagerMembersDirectoryExportCsvResult>> {
  const res = await apiFetch<unknown>(`${MANAGER_MEMBERS_DIRECTORY_API.EXPORT_CSV}${buildDirectoryQueryString(params)}`, {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = ManagerMembersDirectoryExportCsvApiSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export interface ManagerMembersDirectoryEditSeatOption {
  id?: string;
  seatCode: string;
  occupiedShiftIds?: string[];
  occupants?: Array<{ shiftId: string | null; shiftName: string; memberName: string }>;
}

export interface ManagerMembersDirectoryEditOptionsResult {
  plans: Array<{ id?: string; name: string; priceMinor?: number; durationDays?: number }>;
  shifts?: Array<{ id?: string; name: string; startTime?: string | null; endTime?: string | null }>;
  availableSeats?: ManagerMembersDirectoryEditSeatOption[];
  availableLockers?: Array<{ id?: string; lockerCode: string }>;
}

/** Fetches active branch edit options (plans, shifts, seats, lockers) from the directory endpoint. */
export async function fetchManagerMembersDirectoryEditOptions(includeMemberId?: string): Promise<
  ApiResponse<ManagerMembersDirectoryEditOptionsResult>
> {
  const isUuid = Boolean(includeMemberId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(includeMemberId));
  const qs = isUuid ? `?includeMemberId=${encodeURIComponent(includeMemberId!)}` : '';
  const res = await apiFetch<unknown>(`${MANAGER_MEMBERS_DIRECTORY_API.OPTIONS}${qs}`, { method: 'GET' });
  if (!res.success) return res;
  const obj = (res.data ?? {}) as ManagerMembersDirectoryEditOptionsResult;
  return {
    ...res,
    data: {
      plans: Array.isArray(obj.plans) ? obj.plans : [],
      ...(Array.isArray(obj.shifts) ? { shifts: obj.shifts } : {}),
      ...(Array.isArray(obj.availableSeats) ? { availableSeats: obj.availableSeats } : {}),
      ...(Array.isArray(obj.availableLockers) ? { availableLockers: obj.availableLockers } : {}),
    },
  };
}
