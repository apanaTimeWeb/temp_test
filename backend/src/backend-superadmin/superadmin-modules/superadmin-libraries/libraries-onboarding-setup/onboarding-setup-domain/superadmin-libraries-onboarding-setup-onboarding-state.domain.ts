// RESPONSIBILITY: Pure onboarding draft and exact INR minor-unit conversion, no operational writes.
// FLOW: SuperadminLibrariesOnboardingSetupOnboardingStateMapper -> superadmin-libraries-onboarding-setup-onboarding-state.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export interface ShiftDraft { name:string; start:string; end:string }
export interface PlanDraft { name:string; days:number; priceMinor:string; currency:'INR' }
export interface OnboardingDraft {
  id:string; libraryId:string|null; createdById:string; libraryName:string; address:string; city:string; gst:string|null;
  seatCount:number; seatPrefix:string; shiftDraft:ShiftDraft[]; planDraft:PlanDraft[]; workflowView:'overview'; revision:number;
  createdAt:Date; updatedAt:Date; deletedAt:Date|null;
}
function check(ok:unknown):asserts ok {if(!ok)throw new InternalServerErrorException('ONBOARDING.DRAFT.INVALID');}
const bounded=(v:unknown,min:number,max:number):v is string=>typeof v==='string'&&v.trim().length>=min&&v.length<=max;
const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
export function toMinorUnits(price:number):string {
  check(typeof price==='number'&&Number.isFinite(price)&&price>=0);
  const decimal=String(price);check(/^\d+(?:\.\d{1,2})?$/.test(decimal));
  const [whole,fraction='']=decimal.split('.');
  const minor=BigInt(whole)*100n+BigInt(fraction.padEnd(2,'0'));
  check(minor<=BigInt(Number.MAX_SAFE_INTEGER));return minor.toString();
}
export function validateDraft(d:OnboardingDraft):void {
  check(bounded(d.libraryName,2,120)&&bounded(d.address,5,300)&&bounded(d.city,2,120));
  check(d.gst===null||bounded(d.gst,1,32));
  check(Number.isInteger(d.seatCount)&&d.seatCount>=1&&d.seatCount<=9999&&bounded(d.seatPrefix,1,3));
  check(d.workflowView==='overview'&&Number.isSafeInteger(d.revision)&&d.revision>=0);
  check(Array.isArray(d.shiftDraft)&&d.shiftDraft.length>=1&&d.shiftDraft.length<=100);
  for(const shift of d.shiftDraft)check(shift&&bounded(shift.name,1,120)&&typeof shift.start==='string'&&typeof shift.end==='string'&&clock.test(shift.start)&&clock.test(shift.end)&&shift.end>shift.start);
  check(Array.isArray(d.planDraft)&&d.planDraft.length>=1&&d.planDraft.length<=100);
  for(const plan of d.planDraft){
    check(plan&&bounded(plan.name,1,120)&&Number.isSafeInteger(plan.days)&&plan.days>=1&&plan.days<=2147483647);
    check(plan.currency==='INR'&&typeof plan.priceMinor==='string'&&/^\d{1,16}$/.test(plan.priceMinor)&&BigInt(plan.priceMinor)<=BigInt(Number.MAX_SAFE_INTEGER));
  }
}
