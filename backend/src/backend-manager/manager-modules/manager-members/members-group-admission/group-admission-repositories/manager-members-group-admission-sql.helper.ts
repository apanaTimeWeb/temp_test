// RESPONSIBILITY: Parameterized list SQL builder and local blacklist guard helper for group admissions.
// FLOW: ManagerMembersGroupAdmissionRepository / Mid -> manager-members-group-admission-sql.helper.ts

import { ManagerGroupAdmissionConflictException } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { SQL_CHECK_BLACKLIST_BATCH } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';

import type { EntityManager } from 'typeorm';

export async function assertGroupApplicantsNotBlacklisted(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  members: ReadonlyArray<{ readonly phone: string }>,
): Promise<void> {
  const phones = Array.from(
    new Set(
      members
        .map((m) => String(m.phone ?? '').replace(/\D/g, '').slice(-10))
        .filter((digits) => digits.length >= 7),
    ),
  );
  if (phones.length === 0) return;
  const banRows = (await manager.query(SQL_CHECK_BLACKLIST_BATCH, [libraryId, branchId, phones])) as Array<{ id: string }>;
  if (banRows[0]) {
    throw new ManagerGroupAdmissionConflictException('One or more applicants are currently blacklisted and cannot be admitted');
  }
}

export const buildSqlQuery1 = (branchFilter: string, limitParamIdx: number, offsetParamIdx: number): string =>
  `SELECT g.id, g.branch_id, g.group_name, g.organization_name, g.coordinator_name, g.coordinator_phone,
          g.plan_id, g.member_count, g.discount_minor::text, g.total_fee_minor::text, g.currency, g.status::text AS status,
          g.created_at::text,
          (SELECT sh.name
             FROM public.admin_members am
             JOIN public.admin_shifts sh
               ON sh.id = am.shift_id AND sh.library_id = g.library_id
              AND sh.branch_id = g.branch_id AND sh.deleted_at IS NULL
            WHERE am.library_id = g.library_id AND am.branch_id = g.branch_id
              AND am.admission_group_id = g.id AND am.deleted_at IS NULL
            ORDER BY am.created_at ASC, am.id ASC
            LIMIT 1) AS shift_name
     FROM public.manager_admission_groups g
    WHERE g.library_id = $1::uuid AND g.deleted_at IS NULL${branchFilter.replaceAll(/\bbranch_id\b/g, 'g.branch_id')}
    ORDER BY g.created_at DESC, g.id DESC
    LIMIT $${limitParamIdx} OFFSET $${offsetParamIdx}`;
