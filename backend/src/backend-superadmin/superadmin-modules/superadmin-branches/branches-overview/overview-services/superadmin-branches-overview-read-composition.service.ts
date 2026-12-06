// RESPONSIBILITY: Bind owner read orchestration to the shared tenant lease and context-backed authorization.
// FLOW: Host provides already-authorized request context, real permission adapter, registry and routed pool.
import {TenantReadTransactionLease,type ReadContext,type ReadRegistry,type ReadRouter} from '../../../../../core/database/tenant-read-transaction.ts';
import {SuperadminBranchesOverviewContextAuthority,type BranchReadPermissionPort} from './superadmin-branches-overview-context-authority.service.ts';
import {SuperadminBranchesOverviewDirectoryReadService} from './superadmin-branches-overview-directory-read.service.ts';
export function bindBranchReadService(context:ReadContext,registry:ReadRegistry,router:ReadRouter,permissions:BranchReadPermissionPort,masterDatabase:string):SuperadminBranchesOverviewDirectoryReadService {
  return new SuperadminBranchesOverviewDirectoryReadService(new SuperadminBranchesOverviewContextAuthority(context,permissions),registry,new TenantReadTransactionLease(context,registry,router,masterDatabase),masterDatabase);
}
