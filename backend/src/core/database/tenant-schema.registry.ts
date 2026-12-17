import { SuperadminBranchesOverviewEnforceTenantAndHistory1796476031685 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796476031685-SuperadminBranchesOverview-EnforceTenantAndHistory.js';
// RESPONSIBILITY: Explicit tenant-only branch schema registration.
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { SuperadminBranchesOverviewManagerAssignmentEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.js';
import { SuperadminBranchesOverviewCreateBranches1796475552645 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796475552645-SuperadminBranchesOverview-CreateBranches.js';
import { SuperadminBranchesOverviewAddFieldsAndIndexes1796479600005 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796479600005-SuperadminBranchesOverview-AddFieldsAndIndexes.js';
import { SuperadminBranchesOverviewEnsureStateColumn1796600000030 } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/1796600000030-SuperadminBranchesOverview-EnsureStateColumn.js';
export const TENANT_ENTITIES=[SuperadminBranchesOverviewBranchEntity,SuperadminBranchesOverviewManagerAssignmentEntity];
export const TENANT_MIGRATIONS = [SuperadminBranchesOverviewCreateBranches1796475552645, SuperadminBranchesOverviewEnforceTenantAndHistory1796476031685, SuperadminBranchesOverviewAddFieldsAndIndexes1796479600005, SuperadminBranchesOverviewEnsureStateColumn1796600000030];

import {BRANCH_SCHEMA_EVIDENCE} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/superadmin-branches-overview-schema-evidence.js';
import type {TenantMigrationManifest} from '@/core/database/tenant-schema-migration-runner.js';
// Version is supplied by reviewed deployment configuration; never infer a version from current time.
export function createTenantMigrationManifest(version:string):TenantMigrationManifest {
 return Object.freeze({version,migrations:Object.freeze(TENANT_MIGRATIONS.map(Migration=>new Migration().name)),tables:BRANCH_SCHEMA_EVIDENCE});
}
