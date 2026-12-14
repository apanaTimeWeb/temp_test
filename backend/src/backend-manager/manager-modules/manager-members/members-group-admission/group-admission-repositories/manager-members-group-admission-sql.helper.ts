// RESPONSIBILITY: Parameterized SQL builder helpers for Rule 75 compliance.
// FLOW: ManagerMembersGroupAdmissionRepository | ManagerMembersGroupAdmissionRepositoryMid -> manager-members-group-admission-sql.helper.ts

export const buildSqlQuery1 = (branchFilter: string, limitParamIdx: number, offsetParamIdx: number): string =>
  `SELECT id, branch_id, group_name, organization_name, coordinator_name, coordinator_phone,
          plan_id, member_count, discount_minor::text, total_fee_minor::text, currency, status
     FROM public.manager_admission_groups
    WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
    ORDER BY created_at DESC
    LIMIT $${limitParamIdx} OFFSET $${offsetParamIdx}`;
