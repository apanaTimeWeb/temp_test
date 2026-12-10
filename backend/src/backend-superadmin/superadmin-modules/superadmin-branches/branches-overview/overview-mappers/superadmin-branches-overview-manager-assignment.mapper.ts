// RESPONSIBILITY: Map assignment history without leaking ORM relations.
// FLOW: services -> SuperadminBranchesOverviewManagerAssignmentMapper -> mapped output

import { SuperadminBranchesOverviewManagerAssignmentEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-manager-assignment.entity.js';
import { validateAssignmentInterval,type BranchManagerAssignment } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-manager-assignment.domain.js';

export class SuperadminBranchesOverviewManagerAssignmentMapper {
  public static toDomain(e:SuperadminBranchesOverviewManagerAssignmentEntity):BranchManagerAssignment {
    validateAssignmentInterval(e.startsAt,e.endsAt);
    return {id:e.id,libraryId:e.libraryId,branchId:e.branchId,userId:e.userId,startsAt:e.startsAt,endsAt:e.endsAt,reason:e.reason,createdAt:e.createdAt,updatedAt:e.updatedAt,deletedAt:e.deletedAt};
  }
  public static toEntity(d:BranchManagerAssignment):SuperadminBranchesOverviewManagerAssignmentEntity {return Object.assign(new SuperadminBranchesOverviewManagerAssignmentEntity(),this.toDomain(Object.assign(new SuperadminBranchesOverviewManagerAssignmentEntity(),d)));}
}
