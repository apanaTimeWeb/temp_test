// RESPONSIBILITY: Explicit branch ORM/domain translation.
// FLOW: services -> SuperadminBranchesOverviewBranchMapper -> mapped output

import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { validateBranchStatus,type Branch } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-branch.domain.js';

export class SuperadminBranchesOverviewBranchMapper {
  public static toDomain(e:SuperadminBranchesOverviewBranchEntity):Branch {
    return {id:e.id,libraryId:e.libraryId,code:e.code,name:e.name,city:e.city,state:e.state,address:e.address,postalCode:e.postalCode,phone:e.phone,email:e.email,openingDate:e.openingDate,workingHours:e.workingHours,weeklyHolidays:e.weeklyHolidays,capacity:e.capacity,status:validateBranchStatus(e.status),revision:e.revision,createdAt:e.createdAt,updatedAt:e.updatedAt,deletedAt:e.deletedAt};
  }
  public static toEntity(d:Branch):SuperadminBranchesOverviewBranchEntity {return Object.assign(new SuperadminBranchesOverviewBranchEntity(),this.toDomain(Object.assign(new SuperadminBranchesOverviewBranchEntity(),d)));}
}
