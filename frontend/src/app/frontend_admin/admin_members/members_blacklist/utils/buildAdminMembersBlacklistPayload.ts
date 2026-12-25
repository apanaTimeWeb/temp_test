// RESPONSIBILITY: Pure payload builder for admin_members_blacklist create mutations.

import type { createAdminBlacklistEntry } from '@/app/frontend_admin/admin_members/members_blacklist/api/admin_members_blacklist_api';
import type { AdminBlacklistFormSchemaType } from '@/app/frontend_admin/admin_members/members_blacklist/schemas/AdminMembersBlacklistSchema';

function toLocalIsoCalendarDate(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function computeBanValidUntil(duration?: string): string | undefined {
  if (duration === 'TEMPORARY_30_DAYS') return toLocalIsoCalendarDate(30);
  if (duration === 'TEMPORARY_90_DAYS') return toLocalIsoCalendarDate(90);
  if (duration === 'TEMPORARY_180_DAYS') return toLocalIsoCalendarDate(180);
  if (duration === 'TEMPORARY_1_YEAR') return toLocalIsoCalendarDate(365);
  return undefined;
}

export function buildAdminMembersBlacklistPayload(
  values: AdminBlacklistFormSchemaType,
  branchId?: string,
): Parameters<typeof createAdminBlacklistEntry>[0] {
  const validBranchId = branchId && branchId.toUpperCase() !== 'ALL' ? branchId : undefined;
  const trimmedMemberId = values.memberId?.trim() || undefined;
  const explicitValidUntil = values.banDuration !== 'PERMANENT' ? (values.banValidUntil?.trim() || undefined) : undefined;
  const banValidUntil = explicitValidUntil ?? computeBanValidUntil(values.banDuration);
  return {
    ...(validBranchId ? { branchId: validBranchId } : {}),
    ...(trimmedMemberId ? { memberId: trimmedMemberId } : {}),
    studentName: values.name.trim(),
    phone: values.phone.trim(),
    reason: values.reason.trim(),
    blacklistedBy: 'Admin',
    ...(values.previousSeat?.trim() ? { previousSeat: values.previousSeat.trim() } : {}),
    ...(values.category ? { category: values.category } : {}),
    ...(values.banScope ? { banScope: values.banScope } : {}),
    ...(values.banDuration ? { banDuration: values.banDuration } : {}),
    ...(banValidUntil ? { banValidUntil } : {}),
    incidentDate: values.incidentDate?.trim() || toLocalIsoCalendarDate(),
    ...(values.incidentLocation?.trim() ? { incidentLocation: values.incidentLocation.trim() } : {}),
    ...(values.firRefNo?.trim() ? { firRefNo: values.firRefNo.trim() } : {}),
    revokedSeat: values.revokeSeat ?? true,
    revokedLocker: values.revokeLocker ?? true,
    blockedBiometric: values.blockBiometric ?? true,
    confiscatedDeposit: values.confiscateDeposit ?? false,
    ...(values.incidentNotes?.trim() ? { incidentNotes: values.incidentNotes.trim() } : {}),
  };
}
