// RESPONSIBILITY: Parameterized list SQL builder and local blacklist guard helper for group admissions.
// FLOW: ManagerMembersGroupAdmissionRepository / Mid -> manager-members-group-admission-sql.helper.ts

import { ManagerGroupAdmissionConflictException } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { SQL_CHECK_BLACKLIST_BATCH } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';

import type { EntityManager } from 'typeorm';

export async function assertGroupApplicantsNotBlacklisted(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  members: ReadonlyArray<{ readonly phone: string; readonly parentPhone?: string | null }>,
  coordinatorPhone?: string,
): Promise<void> {
  const phones = Array.from(
    new Set(
      [
        ...members.map((m) => m.phone),
        ...members.map((m) => m.parentPhone ?? ''),
        ...(coordinatorPhone ? [coordinatorPhone] : []),
      ]
        .map((raw) => String(raw ?? '').replace(/\D/g, '').slice(-10))
        .filter((digits) => digits.length >= 7),
    ),
  );
  if (phones.length === 0) return;
  const banRows = (await manager.query(SQL_CHECK_BLACKLIST_BATCH, [libraryId, branchId, phones])) as Array<{ id: string }>;
  if (banRows[0]) {
    throw new ManagerGroupAdmissionConflictException('One or more applicants, guardians, or the coordinator are currently blacklisted');
  }
}

export async function assertGroupPhonesNotActiveMembers(
  manager: EntityManager,
  libraryId: string,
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
  const dupRows = (await manager.query(
    `SELECT phone FROM public.admin_members
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('ACTIVE', 'SUSPENDED')
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = ANY($2::text[])
      LIMIT 1`,
    [libraryId, phones],
  )) as Array<{ phone: string }>;
  if (dupRows[0]) {
    throw new ManagerGroupAdmissionConflictException('One or more member phone numbers already belong to active or suspended members');
  }
}

export const buildSqlQuery1 = (whereExtra: string, limitParamIdx: number, offsetParamIdx: number): string =>
  `SELECT g.id, g.branch_id, g.group_name, g.organization_name, g.coordinator_name, g.coordinator_phone,
          g.plan_id, g.member_count, g.discount_minor::text, g.total_fee_minor::text,
          COALESCE((
            SELECT SUM(sub.due_amount_minor)::bigint::text
              FROM public.manager_member_subscriptions sub
              JOIN public.admin_members am
                ON am.id = sub.member_id AND am.library_id = sub.library_id AND am.branch_id = sub.branch_id AND am.deleted_at IS NULL
             WHERE sub.library_id = g.library_id AND sub.branch_id = g.branch_id
               AND am.admission_group_id = g.id AND sub.deleted_at IS NULL
          ), '0') AS due_minor,
          g.currency, g.status::text AS status,
          g.created_at::text,
          (SELECT (
             SELECT STRING_AGG(sh.name, ' + ' ORDER BY sh.start_time ASC, sh.name ASC)
               FROM public.admin_shifts sh
              WHERE sh.library_id = g.library_id
                AND sh.branch_id = g.branch_id
                AND sh.deleted_at IS NULL
                AND (sh.id = am.shift_id OR sh.id = ANY(COALESCE(am.additional_shift_ids, '{}'::uuid[])))
           )
             FROM public.admin_members am
            WHERE am.library_id = g.library_id AND am.branch_id = g.branch_id
              AND am.admission_group_id = g.id AND am.deleted_at IS NULL
            ORDER BY am.created_at ASC, am.id ASC
            LIMIT 1) AS shift_name
     FROM public.manager_admission_groups g
    WHERE g.library_id = $1::uuid AND g.deleted_at IS NULL${whereExtra
      .replaceAll(/\bbranch_id\b/g, 'g.branch_id')
      .replaceAll(/\bgroup_name\b/g, 'g.group_name')
      .replaceAll(/\borganization_name\b/g, 'g.organization_name')
      .replaceAll(/\bcoordinator_name\b/g, 'g.coordinator_name')
      .replaceAll(/\bcoordinator_phone\b/g, 'g.coordinator_phone')
      .replaceAll(/\bid::text\b/g, 'g.id::text')}
    ORDER BY g.created_at DESC, g.id DESC
    LIMIT $${limitParamIdx} OFFSET $${offsetParamIdx}`;
