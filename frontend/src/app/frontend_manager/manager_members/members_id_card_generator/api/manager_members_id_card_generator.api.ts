import { MANAGER_MEMBERS_ID_CARD_GENERATOR_API } from '@/app/frontend_manager/manager_members/members_id_card_generator/config/manager_members_id_card_generator.url_config';
import {
ManagerMembersIdCardGeneratorListResponseSchema,
ManagerStudentDetailResponseSchema,
} from '@/app/frontend_manager/manager_members/members_id_card_generator/schemas/ManagerMembersIdCardGeneratorSchema';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';
import { apiFetch,type ApiResponse } from '@/lib/api';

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
    const normalized = rawList.map((item) => {
      const r = (item ?? {}) as Record<string, unknown>;
      const rawStatus = String(r.status ?? 'Active').toLowerCase();
      const status =
        rawStatus === 'expired'
          ? 'Expired'
          : rawStatus === 'suspended'
            ? 'Suspended'
            : rawStatus === 'blocked'
              ? 'Blocked'
              : 'Active';
      return {
        ...r,
        id: String(r.id ?? ''),
        smartId: String(r.smartId ?? r.memberCode ?? r.id ?? ''),
        name: String(r.name ?? ''),
        phone: String(r.phone ?? ''),
        shift: String(r.shift ?? r.shiftName ?? 'Unassigned'),
        seat: String(r.seat ?? r.seatCode ?? 'Unassigned'),
        status,
        plan: String(r.plan ?? r.planName ?? r.type ?? 'Standard'),
        dueMinor: typeof r.dueMinor === 'number' ? Math.trunc(r.dueMinor) : 0,
        currency: String(r.currency ?? 'INR'),
        joined: String(r.joined ?? r.joinDate ?? ''),
      };
    });
    return ManagerMembersIdCardGeneratorListResponseSchema.parse(normalized);
  }
  throw new Error('Unable to load student records.');
}

export async function fetchManagerStudentById(id: string): Promise<ManagerStudent> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ID_CARD_GENERATOR_API.DETAIL(id));
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load the selected student.');
    }
    return ManagerStudentDetailResponseSchema.parse(response.data);
  }
  throw new Error('Unable to load the selected student.');
}
