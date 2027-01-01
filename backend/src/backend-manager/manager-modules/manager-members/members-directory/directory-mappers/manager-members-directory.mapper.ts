// RESPONSIBILITY: Pure BigInt minor-unit helpers and domain mapper for members directory (Rule 89).
// FLOW: repositories -> manager-members-directory.mapper.ts -> ManagerMembersDirectoryDomain

import { ManagerMembersDirectoryValidationException } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';

import type {
  ManagerMembersDirectoryDomain,
  ManagerMembersDirectoryUiStatus,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type { ManagerDirectorySqlRow } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types.js';

export function parseSafeDirectoryMinor(raw: string | number | null | undefined, field: string): number {
  const str = String(raw ?? '0').trim();
  if (!/^-?\d+$/.test(str)) {
    throw new ManagerMembersDirectoryValidationException(`Invalid minor-unit integer for ${field}`);
  }
  const big = BigInt(str);
  if (big < 0n) return 0;
  if (big > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new ManagerMembersDirectoryValidationException(`${field} exceeds safe integer precision`);
  }
  return Number(big);
}

export function mapDirectoryUiStatus(raw: string): ManagerMembersDirectoryUiStatus {
  switch (raw.toUpperCase()) {
    case 'EXPIRED':
      return 'Expired';
    case 'SUSPENDED':
      return 'Suspended';
    case 'BLOCKED':
      return 'Blocked';
    case 'PENDING':
      return 'Pending';
    case 'ON_LEAVE':
      return 'On Leave';
    default:
      return 'Active';
  }
}

function fmt12h(raw: string | null | undefined): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(raw ?? '').trim());
  if (!m) return '';
  const h = Number(m[1]);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${suffix}`;
}

export class ManagerMembersDirectoryMapper {
  static toDomain(row: ManagerDirectorySqlRow): ManagerMembersDirectoryDomain {
    const primaryShift = row.shift_name
      ? (row.shift_start_time && row.shift_end_time
          ? `${row.shift_name} (${fmt12h(row.shift_start_time)} – ${fmt12h(row.shift_end_time)})`
          : row.shift_name)
      : '';
    const extraShifts = (row.additional_shift_labels ?? '').trim();
    const combinedShift = [primaryShift, extraShifts].filter(Boolean).join(' + ') || undefined;
    return {
      id: row.id,
      smartId: row.member_code ?? '',
      name: row.name,
      phone: row.phone ?? '',
      email: row.email ?? '',
      type: row.plan_name ?? row.category ?? 'General',
      status: mapDirectoryUiStatus(row.status),
      joinDate: row.join_date ?? '',
      expiryDate: row.expiry_date ?? '',
      seat: row.seat_code ?? undefined,
      shift: combinedShift,
      locker: row.locker_code ?? undefined,
      address: row.address ?? undefined,
      dob: row.dob ?? undefined,
      gender: row.gender ?? undefined,
      department: row.department ?? undefined,
      college: row.college ?? undefined,
      preparationFor: row.preparation_for ?? undefined,
      remarks: row.remarks ?? undefined,
      floor: row.floor ?? undefined,
      emergencyContact: row.parent_phone ?? undefined,
      // Live PG admin_members stores parent_email/parent_phone (no separate guardian_name column).
      guardian: row.parent_email ?? undefined,
      parentEmail: row.parent_email ?? undefined,
      securityDepositMinor: parseSafeDirectoryMinor(row.held_deposit_minor ?? 0, 'heldDepositMinor'),
      securityDeposit: (() => {
        const cur = typeof (row as { currency?: string | null }).currency === 'string' && /^[A-Z]{3}$/.test(String((row as { currency?: string | null }).currency).toUpperCase())
          ? String((row as { currency?: string | null }).currency).toUpperCase()
          : 'INR';
        let digits = 2;
        try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).resolvedOptions().maximumFractionDigits ?? 2; } catch { digits = 2; }
        const factor = 10 ** digits;
        return Number((parseSafeDirectoryMinor(row.held_deposit_minor ?? 0, 'heldDepositMinor') / factor).toFixed(digits));
      })(),
      feeStatus: row.fee_status ? String(row.fee_status).toUpperCase() : undefined,
      dueFeeMinor: parseSafeDirectoryMinor(row.due_fee_minor ?? 0, 'dueFeeMinor'),
      referralPoints: Math.max(0, Math.trunc(Number(row.referral_points ?? 0))),
      referredBy: row.referred_by_name ?? undefined,
      ...(row.photo_storage_key ? { photoUrl: `/api/v1/manager/members/directory/${row.id}/photo` } : {}),
      documents: Array.isArray(row.documents) ? row.documents : [],
    };
  }
}
