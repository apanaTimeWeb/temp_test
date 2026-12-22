// RESPONSIBILITY: Parameterized list SQL builder with branch-scoped joins and deterministic tie-breaker sort.
// FLOW: ManagerMembersGroupAdmissionRepositoryMid -> manager-members-group-admission-sql.helper.ts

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
