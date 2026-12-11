import { apiFetch } from '@/lib/api';

export async function fetchManagerMembersDirectory() {
  return apiFetch<unknown>('/api/v1/manager/members/directory', { method: 'GET' });
}

export async function updateManagerMemberProfile(
  id: string,
  body: { name: string; phone: string; email: string },
) {
  return apiFetch<unknown>(`/api/v1/manager/members/directory/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
