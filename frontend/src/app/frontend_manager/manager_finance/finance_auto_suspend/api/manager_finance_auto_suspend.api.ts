import { MANAGER_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/config/manager_finance_auto_suspend.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerAutoSuspendList() {
  return apiFetch<unknown>(MANAGER_FINANCE_AUTO_SUSPEND_API.LIST, { method: 'GET' });
}

export async function reinstateManagerAutoSuspendStudent(studentId: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_FINANCE_AUTO_SUSPEND_API.REINSTATE(studentId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}

