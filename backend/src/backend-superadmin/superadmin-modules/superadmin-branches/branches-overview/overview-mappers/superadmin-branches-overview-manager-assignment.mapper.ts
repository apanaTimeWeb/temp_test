// RESPONSIBILITY: Map assignment history without leaking ORM relations.
import { BranchManagerAssignmentEntity } from '../overview-repositories/superadmin-branches-overview-manager-assignment.entity.js';
import { validateAssignmentInterval,type BranchManagerAssignment } from '../overview-domain/superadmin-branches-overview-manager-assignment.domain.js';
export class BranchManagerAssignmentMapper {
  public static toDomain(e:BranchManagerAssignmentEntity):BranchManagerAssignment {
    validateAssignmentInterval(e.startsAt,e.endsAt);
    return {id:e.id,gymId:e.gymId,branchId:e.branchId,userId:e.userId,startsAt:e.startsAt,endsAt:e.endsAt,reason:e.reason,createdAt:e.createdAt,updatedAt:e.updatedAt,deletedAt:e.deletedAt};
  }
  public static toEntity(d:BranchManagerAssignment):BranchManagerAssignmentEntity {return Object.assign(new BranchManagerAssignmentEntity(),this.toDomain(Object.assign(new BranchManagerAssignmentEntity(),d)));}
}
