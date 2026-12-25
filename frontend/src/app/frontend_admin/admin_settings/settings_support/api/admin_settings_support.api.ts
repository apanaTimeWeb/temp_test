import { ADMIN_SETTINGS_SUPPORT_API } from '@/app/frontend_admin/admin_settings/settings_support/config/admin_settings_support.url_config';
import { apiFetch, apiFetchBlob } from '@/lib/api';
import type { ApiResponse } from '@/lib/apiSchema';

export interface AdminSupportTicketDto {
  id: string;
  libraryId: string;
  branchId: string;
  ticketCode: string;
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  repliesCount: number;
  superadminTicketId: string | null;
  messages?: unknown[];
  resolutionNotes?: string | null;
  attachmentName?: string | null;
  attachmentMime?: string | null;
  attachmentSizeBytes?: number | null;
  createdByUserId?: string | null;
  createdByName?: string | null;
  createdByRole?: string | null;
  createdAt: string;
}

export async function fetchAdminSupportTickets(
  branchId?: string,
  page = 1,
  limit = 100,
): Promise<ApiResponse<AdminSupportTicketDto[] | { items?: AdminSupportTicketDto[] }>> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  return apiFetch<ApiResponse<AdminSupportTicketDto[] | { items?: AdminSupportTicketDto[] }>>(
    `${ADMIN_SETTINGS_SUPPORT_API.LIST}?${params.toString()}`,
    { method: 'GET' },
  );
}

export async function fetchAdminSupportTicketDetail(id: string): Promise<ApiResponse<AdminSupportTicketDto>> {
  return apiFetch<ApiResponse<AdminSupportTicketDto>>(ADMIN_SETTINGS_SUPPORT_API.DETAIL(id), { method: 'GET' });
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

export async function fetchAdminSupportAnnouncements(): Promise<ApiResponse<AdminSupportAnnouncementDto[]>> {
  return apiFetch<ApiResponse<AdminSupportAnnouncementDto[]>>(ADMIN_SETTINGS_SUPPORT_API.ANNOUNCEMENTS, { method: 'GET' });
}

export async function createAdminSupportTicket(
  body: { branchId: string; category: string; priority: string; subject: string; description: string },
  idempotencyKey: string,
): Promise<ApiResponse<AdminSupportTicketDto>> {
  return apiFetch<ApiResponse<AdminSupportTicketDto>>(ADMIN_SETTINGS_SUPPORT_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function replyToAdminSupportTicket(
  ticketId: string,
  message: string,
  idempotencyKey: string,
): Promise<ApiResponse<AdminSupportTicketDto>> {
  return apiFetch<ApiResponse<AdminSupportTicketDto>>(ADMIN_SETTINGS_SUPPORT_API.REPLY(ticketId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({ message }),
  });
}

export async function uploadAdminSupportAttachment(
  ticketId: string,
  file: File,
): Promise<ApiResponse<AdminSupportTicketDto>> {
  const formData = new FormData();
  formData.append('file', file);
  return apiFetch<ApiResponse<AdminSupportTicketDto>>(ADMIN_SETTINGS_SUPPORT_API.UPLOAD_ATTACHMENT(ticketId), {
    method: 'POST',
    body: formData,
  });
}

export async function updateAdminSupportTicketStatus(
  ticketId: string,
  status: 'OPEN' | 'CLOSED',
  idempotencyKey: string,
): Promise<ApiResponse<AdminSupportTicketDto>> {
  return apiFetch<ApiResponse<AdminSupportTicketDto>>(ADMIN_SETTINGS_SUPPORT_API.STATUS(ticketId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status }),
  });
}

export async function fetchAdminSupportAttachmentBlob(ticketId: string): Promise<Blob | null> {
  return apiFetchBlob(ADMIN_SETTINGS_SUPPORT_API.DOWNLOAD_ATTACHMENT(ticketId));
}
