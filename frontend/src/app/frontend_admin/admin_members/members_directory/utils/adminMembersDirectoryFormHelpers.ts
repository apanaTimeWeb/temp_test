// RESPONSIBILITY: Pure date-window and option-ID resolution helpers for admin_members_directory mutations.

export interface MemberFormOptionsArg {
  plans?: ReadonlyArray<{ id: string; name?: string; durationDays?: number; branchId?: string }>;
  shifts?: ReadonlyArray<{ id: string; name?: string; branchId?: string }>;
  seats?: ReadonlyArray<{ id: string; seatCode?: string; branchId?: string }>;
  lockers?: ReadonlyArray<{ id: string; lockerCode?: string; branchId?: string }>;
}

export function toLocalCalendarIsoDate(offsetDays = 0): string {
  const date = new Date();
  if (offsetDays) date.setDate(date.getDate() + offsetDays);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getEnrollmentDateWindow(durationDays = 30): { joinDate: string; expiryDate: string } {
  const safeDays = Number.isFinite(durationDays) && durationDays > 0 ? Math.trunc(durationDays) : 30;
  return { joinDate: toLocalCalendarIsoDate(0), expiryDate: toLocalCalendarIsoDate(safeDays) };
}

export function resolveMemberBranchId(
  branchLabel: string | undefined,
  branches: ReadonlyArray<{ id: string; name: string }>,
  selectedBranch: { id: string; name: string } | null | undefined,
): string | undefined {
  const trimmed = branchLabel?.trim().toLowerCase();
  if (trimmed) {
    const matched = branches.find((b) => b.id.toLowerCase() === trimmed || b.name.toLowerCase() === trimmed);
    if (matched) return matched.id;
  }
  return selectedBranch?.id ?? branches[0]?.id;
}

const UUID_PREFILL_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface MemberPrefillParams {
  name: string;
  phone: string;
  enquiryId?: string;
  branchId?: string;
}

export function sanitizeMemberPrefillParams(params: {
  view?: string | null;
  name?: string | null;
  phone?: string | null;
  enquiryId?: string | null;
  branchId?: string | null;
}): MemberPrefillParams {
  if (params.view?.trim().toLowerCase() !== 'add') return { name: '', phone: '' };
  const name = (params.name ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 120);
  const rawPhone = (params.phone ?? '').trim();
  const hasPlus = rawPhone.startsWith('+');
  const digits = rawPhone.replace(/\D/g, '').slice(0, 15);
  const phone = (hasPlus && digits ? `+${digits}` : digits).slice(0, 16);
  const rawEnquiryId = (params.enquiryId ?? '').trim();
  const rawBranchId = (params.branchId ?? '').trim();
  return {
    name,
    phone,
    ...(UUID_PREFILL_RE.test(rawEnquiryId) ? { enquiryId: rawEnquiryId } : {}),
    ...(UUID_PREFILL_RE.test(rawBranchId) ? { branchId: rawBranchId } : {}),
  };
}

export function resolveMemberOptionIds(
  values: { plan?: string; shift?: string; seat?: string; locker?: string },
  memberOptions?: MemberFormOptionsArg,
) {
  const key = (val?: string) => (val ?? '').trim().toLowerCase();
  const pKey = key(values.plan);
  const shKey = key(values.shift);
  const stKey = key(values.seat);
  const lkKey = key(values.locker);
  const matchedPlan = pKey ? memberOptions?.plans?.find((p) => key(p.name) === pKey || p.id.toLowerCase() === pKey) : undefined;
  const matchedShift = shKey ? memberOptions?.shifts?.find((s) => key(s.name) === shKey || s.id.toLowerCase() === shKey) : undefined;
  const matchedSeat = stKey ? memberOptions?.seats?.find((s) => key(s.seatCode) === stKey || s.id.toLowerCase() === stKey) : undefined;
  const matchedLocker = lkKey ? memberOptions?.lockers?.find((l) => key(l.lockerCode) === lkKey || l.id.toLowerCase() === lkKey) : undefined;
  return { planId: matchedPlan?.id, planDurationDays: matchedPlan?.durationDays, shiftId: matchedShift?.id, seatId: matchedSeat?.id, lockerId: matchedLocker?.id };
}
