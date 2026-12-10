// RESPONSIBILITY: Bind owner read orchestration to the shared tenant lease and context-backed authorization.
// FLOW: controller/service callers -> superadmin-branches-overview-read-composition.service.ts -> domain rules only

/**
 * superadmin-branches-overview-read-composition.service module.
 */

import {TenantReadTransactionLease,type ReadContext,type ReadRegistry,type ReadRouter} from '@/core/database/tenant-read-transaction.js';

import {SuperadminBranchesOverviewContextAuthority,type BranchReadPermissionPort} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-context-authority.service.js';
import {SuperadminBranchesOverviewDirectoryReadService} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-directory-read.service.js';

export function bindBranchReadService(context:ReadContext,registry:ReadRegistry,router:ReadRouter,permissions:BranchReadPermissionPort,masterDatabase:string):SuperadminBranchesOverviewDirectoryReadService {
  return new SuperadminBranchesOverviewDirectoryReadService(new SuperadminBranchesOverviewContextAuthority(context,permissions),registry,new TenantReadTransactionLease(context,registry,router,masterDatabase),masterDatabase);
}
