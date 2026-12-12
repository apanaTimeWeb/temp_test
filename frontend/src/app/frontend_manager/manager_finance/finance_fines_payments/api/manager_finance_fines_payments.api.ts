import { MANAGER_FINANCE_FINES_PAYMENTS_API } from '@/app/frontend_manager/manager_finance/finance_fines_payments/config/manager_finance_fines_payments.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchManagerFinesPayments() {
  return apiFetch<Record<string, unknown>>(MANAGER_FINANCE_FINES_PAYMENTS_API.LIST, { method: 'GET' });
}

