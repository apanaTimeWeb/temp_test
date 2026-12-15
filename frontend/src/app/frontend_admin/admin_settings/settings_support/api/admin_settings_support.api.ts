import { ADMIN_SETTINGS_SUPPORT_API } from '@/app/frontend_admin/admin_settings/settings_support/config/admin_settings_support.url_config';
import { apiFetch } from '@/lib/api';

export async function fetchAdminSupportTickets(branchId?: string) {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  return apiFetch<unknown>(`${ADMIN_SETTINGS_SUPPORT_API.LIST}${qs}`, { method: 'GET' });
}

export interface AdminSupportAnnouncementDto {
  id: string;
  title: string;
  message: string;
  priority: string;
  category: string;
  publishedAt: string;
  validTill: string | null;
}

export async function fetchAdminSupportAnnouncements() {
  return apiFetch<AdminSupportAnnouncementDto[]>(ADMIN_SETTINGS_SUPPORT_API.ANNOUNCEMENTS, { method: 'GET' });
}

export async function createAdminSupportTicket(
  body: {
    branchId: string;
    category: string;
    priority: string;
    subject: string;
    description: string;
  },
  idempotencyKey: string,
) {
  return apiFetch<Record<string, unknown>>(ADMIN_SETTINGS_SUPPORT_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}
