import { ADMIN_MEMBERS_DIRECTORY_API } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

export type AdminMemberMetadataOptionKind = 'CATEGORY' | 'DEPARTMENT';
export type AdminMemberRenewalReminderChannel = 'WHATSAPP' | 'SMS' | 'EMAIL' | 'IN_APP';

export interface AdminMemberMetadataOptionDto {
  id: string;
  kind: AdminMemberMetadataOptionKind;
  value: string;
  createdAt: string;
}

export interface AdminMemberRenewalReminderDto {
  id: string;
  memberId: string;
  branchId: string | null;
  remindedAt: string;
  channel: AdminMemberRenewalReminderChannel;
}

export async function fetchAdminMemberMetadataOptions(
  kind?: AdminMemberMetadataOptionKind,
): Promise<AdminMemberMetadataOptionDto[]> {
  const qs = kind ? `?kind=${encodeURIComponent(kind)}` : '';
  const res = await apiFetch<AdminMemberMetadataOptionDto[]>(
    `${ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS}${qs}`,
    { method: 'GET' },
  );
  if (!res || !res.success || !Array.isArray(res.data)) {
    throw new ApiResponseError(res?.message || 'Failed to load metadata options.', {
      errorCode: res && !res.success ? res.errorCode : undefined,
      statusCode: res && !res.success ? res.statusCode : undefined,
      requestId: res?.requestId,
    });
  }
  return res.data;
}

export async function createAdminMemberMetadataOption(
  payload: { kind: AdminMemberMetadataOptionKind; value: string },
  idempotencyKey: string,
): Promise<AdminMemberMetadataOptionDto | null> {
  const res = await apiFetch<AdminMemberMetadataOptionDto>(
    ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTIONS,
    {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(payload),
    },
  );
  if (!res) return null;
  if (!res.success || !res.data) {
    throw new ApiResponseError(res.message, {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
  }
  return res.data;
}

export async function deleteAdminMemberMetadataOption(
  id: string,
  idempotencyKey: string,
): Promise<boolean> {
  const res = await apiFetch<unknown>(
    ADMIN_MEMBERS_DIRECTORY_API.METADATA_OPTION_DELETE(id),
    {
      method: 'DELETE',
      idempotencyKey,
    },
  );
  if (!res) return false;
  if (!res.success) {
    throw new ApiResponseError(res.message, {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
  return true;
}

export async function fetchAdminMemberRenewalReminders(): Promise<AdminMemberRenewalReminderDto[]> {
  const res = await apiFetch<AdminMemberRenewalReminderDto[]>(
    ADMIN_MEMBERS_DIRECTORY_API.RENEWAL_REMINDERS,
    { method: 'GET' },
  );
  if (!res || !res.success || !Array.isArray(res.data)) {
    throw new ApiResponseError(res?.message || 'Failed to load renewal reminders.', {
      errorCode: res && !res.success ? res.errorCode : undefined,
      statusCode: res && !res.success ? res.statusCode : undefined,
      requestId: res?.requestId,
    });
  }
  return res.data;
}

export async function recordAdminMemberRenewalReminder(
  memberId: string,
  payload: { channel?: AdminMemberRenewalReminderChannel },
  idempotencyKey: string,
): Promise<AdminMemberRenewalReminderDto | null> {
  const res = await apiFetch<AdminMemberRenewalReminderDto>(
    ADMIN_MEMBERS_DIRECTORY_API.MEMBER_RENEWAL_REMINDER(memberId),
    {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(payload),
    },
  );
  if (!res) return null;
  if (!res.success) {
    throw new ApiResponseError(res.message, {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
  return res.data ?? null;
}
