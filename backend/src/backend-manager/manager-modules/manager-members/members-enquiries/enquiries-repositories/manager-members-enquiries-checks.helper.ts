// RESPONSIBILITY: Enquiry blacklist, duplicate open-lead, follow-up cap, and status state-machine checks.
// FLOW: ManagerMembersEnquiriesRepository -> manager-members-enquiries-checks.helper.ts

import {
  MANAGER_MEMBERS_ENQUIRIES_LIMITS,
  MANAGER_MEMBERS_ENQUIRY_ALLOWED_TRANSITIONS,
  type ManagerEnquiryStatusValue,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import { ManagerMembersEnquiriesConflictException } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';

import type { EntityManager } from 'typeorm';

export function assertEnquiryTransitionAllowed(currentStatus: string, nextStatus: ManagerEnquiryStatusValue): void {
  const cur = currentStatus.trim().toUpperCase() as ManagerEnquiryStatusValue;
  if (cur === 'CONVERTED') {
    throw new ManagerMembersEnquiriesConflictException('Converted enquiries are terminal and cannot change status');
  }
  if (nextStatus === 'CONVERTED') {
    throw new ManagerMembersEnquiriesConflictException('Enquiries can only be marked CONVERTED through New Admission');
  }
  const allowed = MANAGER_MEMBERS_ENQUIRY_ALLOWED_TRANSITIONS[cur] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw new ManagerMembersEnquiriesConflictException(`Transition from ${cur} to ${nextStatus} is not allowed`);
  }
}

export async function assertEnquiryPhoneAllowed(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  phone: string,
): Promise<void> {
  const digits = phone.replace(/\D/g, '').slice(-10);
  const banRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE(
          (SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
          'Asia/Kolkata'))::date)
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, branchId, digits],
  )) as Array<{ id: string }>;
  if (banRows[0]) {
    throw new ManagerMembersEnquiriesConflictException('Phone number belongs to a blacklisted entry');
  }

  const dupRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_enquiries
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        AND status IN ('NEW', 'FOLLOW_UP', 'VISITED')
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, branchId, digits],
  )) as Array<{ id: string }>;
  if (dupRows[0]) {
    throw new ManagerMembersEnquiriesConflictException('An active open enquiry already exists for this phone number');
  }
}

export interface EnquiryBranchContextResult {
  readonly branchId: string | null;
  readonly branchName?: string | null;
  readonly address?: string | null;
  readonly phone?: string | null;
  readonly workingHours?: string | null;
}

export async function loadEnquiryBranchMeta(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<EnquiryBranchContextResult> {
  const rows = (await manager.query(
    `SELECT b.name AS "branchName", b.address AS "address",
            COALESCE(NULLIF(BTRIM(bs.support_phone), ''), NULLIF(BTRIM(b.phone), ''), l.contact_phone) AS "phone",
            COALESCE(NULLIF(BTRIM(bs.timing_label), ''), NULLIF(BTRIM(b.working_hours), '')) AS "workingHours"
       FROM public.branches b
       LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
       LEFT JOIN public.admin_branch_settings bs ON bs.library_id = b.library_id AND bs.branch_id = b.id AND bs.deleted_at IS NULL
      WHERE b.library_id = $1::uuid AND b.id = $2::uuid AND b.deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ branchName?: string | null; address?: string | null; phone?: string | null; workingHours?: string | null }>;
  const m = rows[0];
  return {
    branchId,
    ...(m?.branchName !== undefined ? { branchName: m.branchName } : {}),
    ...(m?.address !== undefined ? { address: m.address } : {}),
    ...(m?.phone !== undefined ? { phone: m.phone } : {}),
    ...(m?.workingHours !== undefined ? { workingHours: m.workingHours } : {}),
  };
}

export async function assertFollowUpAllowed(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  enquiryId: string,
  currentStatus: string,
): Promise<void> {
  const cur = currentStatus.trim().toUpperCase();
  if (cur === 'CONVERTED' || cur === 'LOST') {
    throw new ManagerMembersEnquiriesConflictException(`Cannot add follow-up to a ${cur} enquiry`);
  }
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total FROM public.admin_enquiry_follow_ups
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND enquiry_id = $3::uuid AND deleted_at IS NULL`,
    [libraryId, branchId, enquiryId],
  )) as Array<{ total?: number | string }>;
  if (Number(countRows[0]?.total ?? 0) >= MANAGER_MEMBERS_ENQUIRIES_LIMITS.MAX_FOLLOW_UPS_PER_ENQUIRY) {
    throw new ManagerMembersEnquiriesConflictException('Maximum follow-up limit reached for this enquiry');
  }
}
