import { MANAGER_MEMBERS_DIRECTORY_API } from '@/app/frontend_manager/manager_members/members_directory/config/manager_members_directory.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerMembersDirectory() {
  return apiFetch<unknown>(MANAGER_MEMBERS_DIRECTORY_API.LIST, { method: 'GET' });
}

export async function updateManagerMemberProfile(
  id: string,
  body: { name: string; phone: string; email: string },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_MEMBERS_DIRECTORY_API.DETAIL(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
