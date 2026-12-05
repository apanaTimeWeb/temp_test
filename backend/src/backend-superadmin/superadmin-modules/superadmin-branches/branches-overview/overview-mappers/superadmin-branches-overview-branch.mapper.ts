// RESPONSIBILITY: Explicit branch ORM/domain translation.
import { BranchEntity } from '../overview-repositories/superadmin-branches-overview-branch.entity.js';
import { validateBranchStatus,type Branch } from '../overview-domain/superadmin-branches-overview-branch.domain.js';
export class BranchMapper {
  public static toDomain(e:BranchEntity):Branch {
    return {id:e.id,gymId:e.gymId,code:e.code,name:e.name,city:e.city,state:e.state,address:e.address,postalCode:e.postalCode,phone:e.phone,email:e.email,openingDate:e.openingDate,workingHours:e.workingHours,weeklyHolidays:e.weeklyHolidays,capacity:e.capacity,status:validateBranchStatus(e.status),revision:e.revision,createdAt:e.createdAt,updatedAt:e.updatedAt,deletedAt:e.deletedAt};
  }
  public static toEntity(d:Branch):BranchEntity {return Object.assign(new BranchEntity(),this.toDomain(Object.assign(new BranchEntity(),d)));}
}
