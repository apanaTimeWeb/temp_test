// RESPONSIBILITY: Branch owner-local named physical evidence derived from the two registered tenant migrations.
// FLOW: callers in branches-overview -> superadmin-branches-overview-schema-evidence.ts

// Does not replace definition-level, data-integrity or live PostgreSQL verification.

import type {PhysicalTableEvidence} from '@/core/database/tenant-schema-migration-runner.js';

export const BRANCH_SCHEMA_EVIDENCE:readonly PhysicalTableEvidence[]=Object.freeze([
 Object.freeze({table:'branches',constraints:Object.freeze(['PK_branches','UQ_branches_library_id_code','UQ_branches_library_id_id','CHK_branches_code','CHK_branches_name','CHK_branches_city','CHK_branches_capacity','CHK_branches_shifts_count','CHK_branches_allowed_modules','CHK_branches_closure_notes','CHK_branches_status','CHK_branches_revision','CHK_branches_bound_gym']),indexes:Object.freeze(['PK_branches','UQ_branches_library_id_code','UQ_branches_library_id_id','IDX_branches_library_id_status','IDX_branches_library_id_created_at','IDX_branches_gym_active_status','IDX_branches_library_id_name','IDX_branches_library_id_city']),triggers:Object.freeze([])}),
 Object.freeze({table:'branch_manager_assignments',constraints:Object.freeze(['PK_branch_manager_assignments','CHK_branch_manager_assignments_interval','CHK_branch_manager_assignments_reason','FK_branch_manager_assignments_branches_library_id_branch_id','CHK_branch_manager_assignments_bound_gym','CHK_branch_manager_assignments_history_retained']),indexes:Object.freeze(['PK_branch_manager_assignments','IDX_branch_manager_assignments_library_id_branch_id_starts_at','IDX_branch_manager_assignments_user_id','IDX_branch_manager_assignments_library_id_user_id','UQ_branch_manager_assignments_active']),triggers:Object.freeze(['TRG_branch_manager_assignments_history','TRG_branch_manager_assignments_truncate'])})
]);
