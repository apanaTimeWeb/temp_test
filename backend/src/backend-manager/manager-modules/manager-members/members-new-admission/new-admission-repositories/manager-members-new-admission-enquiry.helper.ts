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
