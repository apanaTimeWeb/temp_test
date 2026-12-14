import { MANAGER_LOCKERS_MANAGEMENT_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.url_config';
import {
  ManagerLockersManagementItemSchema,
  ManagerLockersManagementListSchema,
} from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/schemas/ManagerLockersManagementApiSchema';
import type { ManagerLockersManagementSampleLocker as Locker } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/types/ManagerLockersManagementTypes';
import { apiFetch } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from server.',
    requestId,
    statusCode: HTTP_BAD_GATEWAY,
    errorCode: 'INVALID_RESPONSE_SCHEMA',
  };
}

export async function fetchManagerLockers(): Promise<ApiResponse<Locker[]>> {
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS, { method: 'GET' });
  if (!res.success) return res;

  const parsed = ManagerLockersManagementListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<Locker[]>(res.requestId);

  return { ...res, data: parsed.data };
}

export async function allotManagerLocker(
  lockerId: string,
  body: { memberId: string; expiryDate?: string },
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
): Promise<ApiResponse<Locker>> {
  const res = await apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_REPORT_LOST_KEY(lockerId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ fineMinor }),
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
