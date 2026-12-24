import { SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/config/superadmin_communication_notification_center.url_config';
import {
  notificationUsageAnalyticsSchema,
  tenantMessagingWalletSchema,
  topUpTenantWalletSchema,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/schemas/SuperadminCommunicationNotificationCenterSchemas';
import type {
  NotificationTargetAccount,
  NotificationTemplate,
  NotificationUsageAnalytics,
  TenantMessagingWallet,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/types/SuperadminCommunicationNotificationCenterNotificationTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractNotificationCenterArray } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterEnvelope';
import { NotificationCenterRequestError } from '@/app/frontend_superadmin/superadmin_communication/communication_notification_center/utils/SuperadminCommunicationNotificationCenterError';

const UNSAFE_API_MSG_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;
function safeApiError(res: unknown, fallback: string): string {
  const msg = res && typeof res === 'object' ? (res as { message?: unknown }).message : undefined;
  return typeof msg === 'string' && msg.trim() && msg.trim().length <= 180 && !UNSAFE_API_MSG_RE.test(msg) ? msg.trim() : fallback;
}
function toRequestError(res: unknown, fallback: string): NotificationCenterRequestError {
  const obj = res && typeof res === 'object' ? (res as { statusCode?: unknown; errorCode?: unknown }) : undefined;
  const statusCode = typeof obj?.statusCode === 'number' ? obj.statusCode : undefined;
  const errorCode = typeof obj?.errorCode === 'string' ? obj.errorCode : undefined;
  return new NotificationCenterRequestError(safeApiError(res, fallback), statusCode, errorCode);
}

function extractPayloadObject(res: unknown): Record<string, unknown> | null {
  if (!res || typeof res !== 'object') return null;
  const record = res as Record<string, unknown>;
  if ('success' in record && record.success === false) return null;
  if ('data' in record && record.data && typeof record.data === 'object' && !Array.isArray(record.data)) {
    return record.data as Record<string, unknown>;
  }
  return record;
}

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
  const items = extractNotificationCenterArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeTemplateRecord((item ?? {}) as Record<string, unknown>)),
    };
  }
  if (res && typeof res === 'object' && 'success' in res && res.success && Array.isArray((res as ApiResponse<NotificationTemplate[]>).data)) {
    return res as ApiResponse<NotificationTemplate[]>;
  }
  throw toRequestError(res, 'Failed to load notification templates');
}

/** Update a notification template with Idempotency-Key */
export async function updateSuperadminNotificationTemplate(
  id: string,
  payload: Partial<NotificationTemplate>,
  idempotencyKey: string
): Promise<ApiResponse<NotificationTemplate>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.updateTemplate(id), {
    method: 'PATCH',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      id,
      ...(payload.category ? { category: payload.category } : {}),
      ...(payload.name ? { name: payload.name } : {}),
      ...(payload.description ? { description: payload.description } : {}),
      ...(payload.defaultPriority ? { defaultPriority: payload.defaultPriority } : {}),
      ...(payload.supportedChannels ? { supportedChannels: payload.supportedChannels } : {}),
      ...(payload.variables ? { variables: payload.variables } : {}),
      ...(payload.channelTemplates ? { channelTemplates: payload.channelTemplates } : {}),
      ...(typeof payload.active === 'boolean' ? { active: payload.active } : {}),
    }),
  });
  const unwrapped = extractPayloadObject(res);
  if (unwrapped && 'id' in unwrapped) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeTemplateRecord(unwrapped),
    };
  }
  throw toRequestError(res, 'Failed to update notification template');
}

/** Fetch notification channel usage & delivery analytics */
export async function fetchSuperadminNotificationUsage(): Promise<ApiResponse<NotificationUsageAnalytics>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.usage, {
    method: 'GET',
  });
  const unwrapped = extractPayloadObject(res);
  if (unwrapped) {
    const parsed = notificationUsageAnalyticsSchema.safeParse(unwrapped);
    if (parsed.success) {
      return {
        ...(res as ApiResponse<unknown>),
        success: true,
        data: parsed.data,
      };
    }
  }
  throw toRequestError(res, 'Failed to load notification usage analytics');
}

/** Fetch pre-configured library accounts for account-specific dispatch */
export async function fetchSuperadminTargetAccounts(): Promise<ApiResponse<NotificationTargetAccount[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.accounts, {
    method: 'GET',
  });
  const items = extractNotificationCenterArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items as NotificationTargetAccount[],
    };
  }
  if (res && typeof res === 'object' && 'success' in res && res.success && Array.isArray((res as ApiResponse<NotificationTargetAccount[]>).data)) {
    return res as ApiResponse<NotificationTargetAccount[]>;
  }
  throw toRequestError(res, 'Failed to load target accounts');
}

/** Fetch per-library messaging escrow wallets from PostgreSQL */
export async function fetchSuperadminTenantWallets(): Promise<ApiResponse<TenantMessagingWallet[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.wallets, {
    method: 'GET',
  });
  const items = extractNotificationCenterArray(res);
  if (items) {
    const validated: TenantMessagingWallet[] = [];
    for (const item of items) {
      const parsed = tenantMessagingWalletSchema.safeParse(item);
      if (parsed.success) validated.push(parsed.data);
    }
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: validated,
    };
  }
  throw toRequestError(res, 'Failed to load tenant messaging wallets');
}

/** Atomically top up a library messaging escrow wallet in PostgreSQL */
export async function topUpSuperadminTenantWallet(
  libraryId: string,
  amountInr: number,
  idempotencyKey: string
): Promise<ApiResponse<TenantMessagingWallet>> {
  const inputCheck = topUpTenantWalletSchema.safeParse({ libraryId, amountInr });
  if (!inputCheck.success) {
    throw new Error(inputCheck.error.issues[0]?.message || 'Invalid wallet top-up request');
  }

  const res = await apiFetch<unknown>(SUPERADMIN_COMMUNICATION_NOTIFICATION_CENTER_API.topUpWallet(libraryId), {
    method: 'POST', idempotencyKey, headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ amountInr: inputCheck.data.amountInr }),
  });
  const unwrapped = extractPayloadObject(res);
  if (unwrapped) {
    const parsed = tenantMessagingWalletSchema.safeParse(unwrapped);
    if (parsed.success) return { ...(res as ApiResponse<unknown>), success: true, data: parsed.data };
  }
  throw toRequestError(res, 'Failed to top up tenant messaging wallet');
}
