// RESPONSIBILITY: Pure API row/status/SLA mapping helpers for admin_members_enquiries (Rule 75 split).
// FLOW: admin_members_enquiries_api.ts -> admin_members_enquiries_api_mapper.ts -> Enquiry UI models

import type { Enquiry, EnquirySource, EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { ApiResponseError } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

export function mapBackendStatusToUi(status: unknown): EnquiryStatus {
  const s = String(status ?? '').trim().toUpperCase();
  if (s === 'VISITED') return 'Visited';
  if (s === 'FOLLOW_UP' || s === 'INTERESTED') return 'Interested';
  if (s === 'CONVERTED') return 'Converted';
  if (s === 'LOST') return 'Lost';
  return 'New';
}

export function mapUiStatusToBackend(status: EnquiryStatus): 'NEW' | 'FOLLOW_UP' | 'VISITED' | 'CONVERTED' | 'LOST' {
  if (status === 'Visited') return 'VISITED';
  if (status === 'Interested') return 'FOLLOW_UP';
  if (status === 'Converted') return 'CONVERTED';
  if (status === 'Lost') return 'LOST';
  return 'NEW';
}

export function extractArray(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.items)) return obj.items as Array<Record<string, unknown>>;
    if (Array.isArray(obj.records)) return obj.records as Array<Record<string, unknown>>;
  }
  return [];
}

function toLocalCalendarIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function resolveSlaFlags(
  followUpDate: unknown,
  uiStatus: EnquiryStatus,
): { isOverdue: boolean; isToday: boolean; isUpcoming: boolean } {
  if (uiStatus === 'Converted' || uiStatus === 'Lost') {
    return { isOverdue: false, isToday: false, isUpcoming: false };
  }
  const dateStr = typeof followUpDate === 'string' ? followUpDate.slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { isOverdue: false, isToday: false, isUpcoming: false };
  }
  const todayStr = toLocalCalendarIsoDate();
  if (dateStr < todayStr) return { isOverdue: true, isToday: false, isUpcoming: false };
  if (dateStr === todayStr) return { isOverdue: false, isToday: true, isUpcoming: false };
  return { isOverdue: false, isToday: false, isUpcoming: true };
}

export function mapRowToEnquiry(row: Record<string, unknown>): Enquiry {
  const name = displayValue(row.name);
  const addedDate = String(row.enquiryDate ?? row.createdAt ?? '').slice(0, 10);
  const followUpsRaw = Array.isArray(row.followUps) ? (row.followUps as Array<Record<string, unknown>>) : [];
  const rawInitials = name
    .replace(/[^A-Za-z0-9\s]/g, '')
    .trim()
    .slice(0, 2)
    .toUpperCase();
  const status = mapBackendStatusToUi(row.status);
  const latestFollowUpDate = row.latestFollowUpDate ?? followUpsRaw[0]?.followUpDate;
  const slaFlags = resolveSlaFlags(latestFollowUpDate, status);

  return {
    id: String(row.id ?? ''),
    name,
    phone: String(row.phone ?? ''),
    shift: displayValue(row.preferredShift),
    status,
    handledBy: displayValue(row.handledBy),
    addedDate,
    enquiryDate: addedDate,
    avatar: rawInitials || '—',
    ...(typeof row.branchId === 'string' && row.branchId.length > 0 ? { branchId: row.branchId } : {}),
    preferredBranch: typeof row.branchName === 'string' && row.branchName.trim() ? row.branchName.trim() : undefined,
    source: (row.source ? String(row.source) : undefined) as EnquirySource | undefined,
    notes: row.notes ? String(row.notes) : undefined,
    ...(typeof row.lostReason === 'string' && row.lostReason.trim() ? { lostReason: row.lostReason.trim() } : {}),
    ...(typeof row.convertedMemberId === 'string' && row.convertedMemberId.trim() ? { convertedMemberId: row.convertedMemberId.trim() } : {}),
    ...slaFlags,
    followUps: followUpsRaw.map((f, idx) => {
      const createdRaw = String(f.createdAt ?? '').trim();
      const createdDt = createdRaw ? new Date(createdRaw) : null;
      const validDt = createdDt && !Number.isNaN(createdDt.getTime()) ? createdDt : null;
      const localDate = validDt
        ? `${validDt.getFullYear()}-${String(validDt.getMonth() + 1).padStart(2, '0')}-${String(validDt.getDate()).padStart(2, '0')}`
        : createdRaw.slice(0, 10);
      const localTime = validDt
        ? `${String(validDt.getHours()).padStart(2, '0')}:${String(validDt.getMinutes()).padStart(2, '0')}`
        : createdRaw.slice(11, 16);
      return {
        id: String(f.id ?? idx + 1),
        date: f.followUpDate ? String(f.followUpDate).slice(0, 10) : localDate,
        time: localTime,
        remark: displayValue(f.remark),
        by: displayValue(f.byStaff),
      };
    }),
  };
}

export function toApiError(res: { success: boolean; message: string; errorCode?: string; statusCode?: number; requestId?: string }): ApiResponseError {
  return new ApiResponseError(res.message, {
    errorCode: !res.success ? res.errorCode : undefined,
    statusCode: !res.success ? res.statusCode : undefined,
    requestId: res.requestId,
  });
}
