import { InternalServerErrorException } from '@nestjs/common';
// RESPONSIBILITY: Pure assignment history; userId is a logical global reference.
export interface BranchManagerAssignment {
  id:string;libraryId:string;branchId:string;userId:string;startsAt:Date;endsAt:Date|null;reason:string|null;
  createdAt:Date;updatedAt:Date;deletedAt:Date|null;
}
export function validateAssignmentInterval(start:Date,end:Date|null):void {
  if(!(start instanceof Date)||!Number.isFinite(start.valueOf())||(end!==null&&(!(end instanceof Date)||!Number.isFinite(end.valueOf())||end<=start)))throw new InternalServerErrorException('BRANCH.ASSIGNMENT.INTERVAL_INVALID');
}
