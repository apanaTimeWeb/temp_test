// RESPONSIBILITY: Pure branch directory state; owner-derived metrics are not persisted here.
// FLOW: SuperadminBranchesOverviewBranchMapper -> superadmin-branches-overview-branch.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export type BranchStatus='active'|'suspended'|'deactivated'|'closed';
export interface Branch {
  id:string;libraryId:string;code:string;name:string;city:string;state:string|null;address:string|null;postalCode:string|null;
  phone:string|null;email:string|null;openingDate:string|null;workingHours:string|null;weeklyHolidays:string|null;
  capacity:number|null;status:BranchStatus;revision:number;createdAt:Date;updatedAt:Date;deletedAt:Date|null;
}
export function validateBranchStatus(v:unknown):BranchStatus {
  if(v!=='active'&&v!=='suspended'&&v!=='deactivated'&&v!=='closed')throw new InternalServerErrorException('BRANCH.STATUS.INVALID');
  return v;
}
