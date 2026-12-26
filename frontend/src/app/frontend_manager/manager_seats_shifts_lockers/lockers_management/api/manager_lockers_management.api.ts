import { StatusCodes } from 'http-status-codes';
import { MANAGER_LOCKERS_MANAGEMENT_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.url_config';
import {
  ManagerLockersManagementItemSchema,
  ManagerLockersManagementListSchema,
  ManagerLockersManagementMemberOptionsSchema,
  ManagerLockersManagementPolicySchema,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/schemas/ManagerLockersManagementApiSchema';
import type {
  ManagerLockerPolicy,
  ManagerLockersManagementSampleLocker as Locker,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import type { LockerAssignableStudent } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementStudentDropdown';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from server.',
    requestId,
    statusCode: StatusCodes.BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

export async function fetchManagerLockers(): Promise<ApiResponse<Locker[]>> {
  const all: Locker[] = [];
  let lastRes: ApiResponse<unknown> | null = null;
  for (let page = 1; page <= 10; page += 1) {
    const res = await apiFetch<unknown>(`${MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS}?page=${page}&limit=100`, { method: 'GET' });
    if (!res.success) return res;
    const parsed = ManagerLockersManagementListSchema.safeParse(res.data);
    if (!parsed.success) return invalidContractResponse<Locker[]>(res.requestId);
    all.push(...parsed.data);
    lastRes = res;
    const hasNext = (res as { meta?: { hasNextPage?: boolean } }).meta?.hasNextPage === true;
    if (!hasNext || parsed.data.length === 0) break;
  }
  return { ...(lastRes as ApiResponse<Locker[]>), success: true, data: all };
}

export async function fetchManagerLockerMemberOptions(): Promise<ApiResponse<LockerAssignableStudent[]>> {
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.MEMBER_OPTIONS, { method: 'GET' });
  if (!res.success) return res;

  const parsed = ManagerLockersManagementMemberOptionsSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<LockerAssignableStudent[]>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function createManagerLocker(
  body: { lockerCode: string; keyNumber?: string; status?: 'FREE' | 'MAINTENANCE' },
  idempotencyKey: string,
): Promise<ApiResponse<Locker>> {
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;

  const parsed = ManagerLockersManagementItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<Locker>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function allotManagerLocker(
  lockerId: string,
  body: { memberId: string; expiryDate?: string; keyNumber?: string },
  idempotencyKey: string,
): Promise<ApiResponse<Locker>> {
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_ALLOT(lockerId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;

  const parsed = ManagerLockersManagementItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<Locker>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function reportManagerLockerLostKey(
  lockerId: string,
  fineMinor: number,
  idempotencyKey: string,
  options?: { deductFromDeposit?: boolean; vacateNow?: boolean; notes?: string },
): Promise<ApiResponse<Locker>> {
  const body = options ? { fineMinor, ...options } : { fineMinor };
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_REPORT_LOST_KEY(lockerId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;

  const parsed = ManagerLockersManagementItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<Locker>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function releaseManagerLocker(
  lockerId: string,
  idempotencyKey: string,
): Promise<ApiResponse<Locker>> {
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_RELEASE(lockerId), {
    method: 'PATCH',
    idempotencyKey,
  });
  if (!res.success) return res;

  const parsed = ManagerLockersManagementItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<Locker>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function fetchManagerLockerPolicy(): Promise<ApiResponse<ManagerLockerPolicy | null>> {
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.POLICY, { method: 'GET' });
  if (!res.success) return res;

  const parsed = ManagerLockersManagementPolicySchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerLockerPolicy | null>(res.requestId);

  return { ...res, data: parsed.data };
}
