import { MANAGER_LOCKERS_MANAGEMENT_API } from '@/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/config/manager_lockers_management.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerLockers() {
  return apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKERS, { method: 'GET' });
}

export async function allotManagerLocker(
  lockerId: string,
  body: { memberId: string; expiryDate?: string },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_ALLOT(lockerId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

export async function reportManagerLockerLostKey(
  lockerId: string,
  fineMinor: number,
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_REPORT_LOST_KEY(lockerId), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ fineMinor }),
  });
}

export async function releaseManagerLocker(lockerId: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_LOCKERS_MANAGEMENT_API.LOCKER_RELEASE(lockerId), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
}
