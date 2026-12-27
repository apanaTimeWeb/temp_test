import { MANAGER_MEMBERS_ID_CARD_GENERATOR_API } from '@/app/frontend_manager/manager_members/members_id_card_generator/config/manager_members_id_card_generator.url_config';
import {
ManagerMembersIdCardGeneratorListResponseSchema,
ManagerStudentDetailResponseSchema,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/schemas/ManagerMembersIdCardGeneratorSchema';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import {
  formatIdCardLocalIsoDate,
  IdCardRequestError,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/utils/ManagerMembersIdCardGeneratorCurrencyFormatting';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';

function unwrapManagerApiResponse<T>(response: ApiResponse<T>, fallbackMessage: string): T {
  if (!response.success) {
    throw Object.assign(new Error(response.message || fallbackMessage), {
      code: response.errorCode,
      status: response.statusCode,
      requestId: response.requestId,
    });
  }
  return response.data;
}

function normalizeCandidateRow(item: unknown): Record<string, unknown> {
  const r = (item ?? {}) as Record<string, unknown>;
  const rawStatus = String(r.status ?? '').trim().toLowerCase();
  const status =
    rawStatus === 'active'
      ? 'Active'
      : rawStatus === 'expired'
        ? 'Expired'
        : rawStatus === 'suspended'
          ? 'Suspended'
          : rawStatus === 'blocked' || rawStatus === 'blacklisted'
            ? 'Blocked'
            : rawStatus === 'pending'
              ? 'Pending'
              : 'Inactive';
  const optStr = (val: unknown) => (typeof val === 'string' && val.trim() ? val.trim() : undefined);
  const joinedVal = optStr(r.joined) ?? optStr(r.joinDate) ?? formatIdCardLocalIsoDate();
  const phoneVal = optStr(r.phone) ?? '';
  const rawPhotoUrl = optStr(r.photoUrl);
  const rawAvatar = optStr(r.avatar) ?? rawPhotoUrl;
  const avatarVal = rawAvatar && (/^https?:\/\//i.test(rawAvatar) || /^\/api\/v1\/manager\/members\/new-admission\/[0-9a-f-]+\/photo$/i.test(rawAvatar))
    ? rawAvatar
    : undefined;
  return {
    ...r,
    id: String(r.id ?? ''),
    smartId: String(r.smartId ?? r.memberCode ?? r.id ?? ''),
    name: String(r.name ?? ''),
    phone: phoneVal,
    shift: String(r.shift ?? r.shiftName ?? 'Unassigned'),
    seat: String(r.seat ?? r.seatCode ?? 'Unassigned'),
    status,
    plan: String(r.plan ?? r.planName ?? r.type ?? 'Standard'),
    dueMinor: typeof r.dueMinor === 'number' ? Math.trunc(r.dueMinor) : 0,
    currency: String(r.currency ?? 'INR'),
    joined: joinedVal,
    locker: optStr(r.locker),
    expiryDate: optStr(r.expiryDate),
    branch: optStr(r.branch),
    brandName: optStr(r.brandName),
    qrPayload: optStr(r.qrPayload),
    cardStatus: optStr(r.cardStatus),
    college: optStr(r.college),
    wifiSsid: optStr(r.wifiSsid),
    wifiPassword: optStr(r.wifiPassword),
    wifiConfigured: typeof r.wifiConfigured === 'boolean' ? r.wifiConfigured : undefined,
    helpdeskPhone: optStr(r.helpdeskPhone),
    emergencyPhone: optStr(r.emergencyPhone),
    cardId: optStr(r.cardId),
    cardNumber: optStr(r.cardNumber),
    printCount: typeof r.printCount === 'number' ? Math.trunc(r.printCount) : undefined,
    photoUrl: rawPhotoUrl,
    avatar: avatarVal,
  };
}

export async function fetchManagerIdCardGenerator(): Promise<ManagerStudent[]> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ID_CARD_GENERATOR_API.LIST);
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load student records.');
    }
    const rawList = Array.isArray(response.data)
      ? response.data
      : Array.isArray((response.data as { items?: unknown[] } | null)?.items)
        ? (response.data as { items: unknown[] }).items
        : [];
    return ManagerMembersIdCardGeneratorListResponseSchema.parse(rawList.map(normalizeCandidateRow));
  }
  throw new IdCardRequestError('Unable to load student records.', StatusCodes.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
}

export async function fetchManagerStudentById(id: string): Promise<ManagerStudent> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ID_CARD_GENERATOR_API.DETAIL(id));
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load the selected student.');
    }
    return ManagerStudentDetailResponseSchema.parse(normalizeCandidateRow(response.data));
  }
  throw new IdCardRequestError('Unable to load the selected student.', StatusCodes.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
}

export async function generateManagerIdCard(
  body: { memberId: string; templateCode?: string },
  idempotencyKey: string,
) {
  return apiFetch<unknown>(MANAGER_MEMBERS_ID_CARD_GENERATOR_API.ISSUE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}

export async function recordManagerIdCardPrint(cardId: string, idempotencyKey: string) {
  return apiFetch<unknown>(MANAGER_MEMBERS_ID_CARD_GENERATOR_API.RECORD_PRINT(cardId), {
    method: 'PATCH',
    idempotencyKey,
  });
}
