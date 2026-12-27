// RESPONSIBILITY: Read-only tenant- and branch-scoped enquiry prefill lookup for admission conversion.
// FLOW: ManagerMembersNewAdmissionService -> fetchEnquiryPrefill -> public.admin_enquiries

import {
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNewAdmissionEnquiryPrefillDomain } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type { ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

interface EnquiryPrefillRow {
  readonly id: string;
  readonly branch_id: string;
  readonly name: string;
  readonly phone: string;
  readonly preferred_shift: string | null;
  readonly notes: string | null;
  readonly status: string;
}

export async function fetchAdmissionEnquiryPrefill(
  manager: EntityManager,
  libraryId: string,
  enquiryId: string,
  actor: ManagerAdmissionActorContext = {},
): Promise<ManagerNewAdmissionEnquiryPrefillDomain> {
  const rows = (await manager.query(
    `SELECT id::text AS id, branch_id::text AS branch_id, name, phone, preferred_shift, notes, status::text AS status
       FROM public.admin_enquiries
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, enquiryId],
  )) as EnquiryPrefillRow[];

  const row = rows[0];
  if (!row) {
    throw new ManagerNewAdmissionNotFoundException('Enquiry not found');
  }
  if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
    throw new ManagerNewAdmissionForbiddenException('Enquiry belongs to another branch');
  }
  return {
    id: row.id,
    branchId: row.branch_id,
    name: row.name,
    phone: row.phone,
    preferredShift: row.preferred_shift ?? null,
    notes: row.notes ?? null,
    status: row.status,
  };
}

/** Resolves an active branch-scoped referrer member ID by UUID or member code/phone/name. */
export async function resolveActiveReferrer(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  referredByMemberId?: string,
  referredBy?: string,
): Promise<string | null> {
  if (referredByMemberId) {
    const chk = (await manager.query(
      `SELECT id FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId, referredByMemberId],
    )) as Array<{ id: string }>;
    if (!chk[0]) throw new ManagerNewAdmissionNotFoundException('Active referrer member not found in branch');
    return referredByMemberId;
  }
  if (referredBy?.trim()) {
    const refRows = (await manager.query(
      `SELECT id FROM public.admin_members WHERE library_id = $1::uuid AND branch_id = $2::uuid AND status = 'ACTIVE'::public.admin_members_status_enum AND deleted_at IS NULL
          AND (LOWER(member_code) = LOWER($3) OR phone = $3 OR LOWER(name) = LOWER($3)) LIMIT 1`,
      [libraryId, branchId, referredBy.trim()],
    )) as Array<{ id: string }>;
    return refRows[0]?.id ?? null;
  }
  return null;
}
