import { MANAGER_FINANCE_TRUST_SCORES_API } from '@/app/frontend_manager/manager_finance/finance_trust_scores/config/manager_finance_trust_scores.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchManagerTrustScores() {
  return apiFetch<unknown>(MANAGER_FINANCE_TRUST_SCORES_API.LIST, { method: 'GET' });
}

