import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/config/superadmin_communication_notification_center.url_config';
import type {
  NotificationTargetAccount,
  NotificationTemplate,
  NotificationUsageAnalytics,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';

function normalizeTemplateRecord(raw: Record<string, unknown>): NotificationTemplate {
  const emptyVariant = (channel: 'EMAIL' | 'SMS' | 'WHATSAPP') => ({
    channel,
    enabled: true,
    body: String(raw.description ?? ''),
  });
  return {
    id: String(raw.id ?? ''),
    category: (raw.category as NotificationTemplate['category']) ?? 'PRODUCT_ANNOUNCEMENT',
    name: String(raw.name ?? ''),
    description: String(raw.description ?? ''),
    defaultPriority: (raw.defaultPriority as NotificationTemplate['defaultPriority']) ?? 'NORMAL',
    supportedChannels: Array.isArray(raw.supportedChannels)
      ? (raw.supportedChannels as NotificationTemplate['supportedChannels'])
      : ['EMAIL', 'SMS', 'WHATSAPP'],
    variables: Array.isArray(raw.variables) ? (raw.variables as string[]) : [],
    channelTemplates: (raw.channelTemplates as NotificationTemplate['channelTemplates']) ?? {
      email: emptyVariant('EMAIL'),
      sms: emptyVariant('SMS'),
      whatsapp: emptyVariant('WHATSAPP'),
    },
    lastModified: String(raw.lastModified ?? raw.updatedAt ?? new Date().toISOString()),
    modifiedBy: String(raw.modifiedBy ?? 'SuperAdmin'),
    active: typeof raw.active === 'boolean' ? raw.active : true,
  };
}

/** Fetch all 10 mandated notification templates */
export async function fetchSuperadminNotificationTemplates(): Promise<ApiResponse<NotificationTemplate[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.templates, {
    method: 'GET',
  });
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeTemplateRecord((item ?? {}) as Record<string, unknown>)),
    };
  }
  if (res && res.success && Array.isArray(res.data)) return res as ApiResponse<NotificationTemplate[]>;
  throw new Error((res as { message?: string })?.message || 'Failed to load notification templates');
}

/** Update a notification template with Idempotency-Key */
export async function updateSuperadminNotificationTemplate(
  id: string,
  payload: Partial<NotificationTemplate>,
  idempotencyKey: string
): Promise<ApiResponse<NotificationTemplate>> {
  const res = await apiFetch<NotificationTemplate>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.updateTemplate(id), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      id,
      name: payload.name ?? id,
      description: payload.description ?? 'Updated notification template',
      defaultPriority: payload.defaultPriority ?? 'NORMAL',
    }),
  });
  if (res && res.success && res.data) return res;
  throw new Error((res as { message?: string })?.message || 'Failed to update notification template');
}

/** Fetch notification channel usage & delivery analytics */
export async function fetchSuperadminNotificationUsage(): Promise<ApiResponse<NotificationUsageAnalytics>> {
  const res = await apiFetch<NotificationUsageAnalytics>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.usage, {
    method: 'GET',
  });
  if (res && res.success && res.data) return res;
  throw new Error((res as { message?: string })?.message || 'Failed to load notification usage analytics');
}

/** Fetch pre-configured library accounts for account-specific dispatch */
export async function fetchSuperadminTargetAccounts(): Promise<ApiResponse<NotificationTargetAccount[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.accounts, {
    method: 'GET',
  });
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items as NotificationTargetAccount[],
    };
  }
  if (res && res.success && Array.isArray(res.data)) return res as ApiResponse<NotificationTargetAccount[]>;
  throw new Error((res as { message?: string })?.message || 'Failed to load target accounts');
}
