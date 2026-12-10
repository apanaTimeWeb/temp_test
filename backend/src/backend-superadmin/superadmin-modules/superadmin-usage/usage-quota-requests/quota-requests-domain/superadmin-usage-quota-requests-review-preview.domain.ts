// RESPONSIBILITY: Validate a proposed quota review against trusted snapshots; no writes or charges.
// FLOW: SuperadminUsageQuotaRequestsPendingReadRepository | SuperadminUsageQuotaRequestsReviewPreparationService -> superadmin-usage-quota-requests-review-preview.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

import {quotaQuantity,quotaResources} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-domain/superadmin-usage-quota-requests-candidate.domain.js';

export interface PendingQuotaSnapshot {
  id:string; libraryId:string; resourceType:string; unit:string; requestedLimit:string;
  currentLimit:string; status:string; revision:number; submittedById:string;
}
export interface AuthoritativeQuotaSnapshot {
  libraryId:string; resourceType:string; unit:string; currentLimit:string; currentUsage:string;
  revision:string;
}
export type ReviewProposal = {decision:'APPROVE'; expectedRevision:number; approvedLimit:string; notes?:string} |
  {decision:'REJECT'; expectedRevision:number; reason:string};
export type ReviewPreview = {requestId:string; libraryId:string; requestRevision:number; quotaRevision:string; reviewerId:string} &
  ({decision:'APPROVE'; approvedLimit:string; notes:string|null}|{decision:'REJECT'; reason:string});
function reviewText(v:unknown, required:boolean):string|null {
  if (v===undefined&&!required) return null;
  if(typeof v!=='string'||v.includes('\u0000')||!v.trim()||Array.from(v.trim()).length>4000) throw new InternalServerErrorException('INVALID_REVIEW_TEXT');
  return v.trim();
}
const nonblank=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
export function previewQuotaReview(request:PendingQuotaSnapshot, quota:AuthoritativeQuotaSnapshot, reviewerId:string, proposal:ReviewProposal):ReviewPreview {
  if(!request||!nonblank(request.id)||!nonblank(request.libraryId)||!nonblank(reviewerId)||reviewerId===request.submittedById||!nonblank(request.submittedById)) throw new InternalServerErrorException('INVALID_REVIEW_ACTOR');
  if(!proposal||typeof proposal!=='object') throw new InternalServerErrorException('INVALID_REVIEW_DECISION');
  if(request.status!=='PENDING'||!Number.isInteger(request.revision)||request.revision<0||request.revision>=2147483647||proposal.expectedRevision!==request.revision) throw new InternalServerErrorException('STALE_QUOTA_REQUEST');
  if(!quotaResources.some(r=>r===request.resourceType)||!nonblank(request.unit)||!quota||quota.libraryId!==request.libraryId||quota.resourceType!==request.resourceType||quota.unit!==request.unit||!nonblank(quota.revision)) throw new InternalServerErrorException('QUOTA_SCOPE_MISMATCH');
  const current=quotaQuantity(quota.currentLimit), usage=quotaQuantity(quota.currentUsage), requested=quotaQuantity(request.requestedLimit);
  if(quotaQuantity(request.currentLimit)!==current||requested<=current) throw new InternalServerErrorException('STALE_QUOTA_SNAPSHOT');
  const common={requestId:request.id,libraryId:request.libraryId,requestRevision:request.revision,quotaRevision:quota.revision,reviewerId};
  if(proposal.decision==='APPROVE') {
    const approved=quotaQuantity(proposal.approvedLimit);
    if(approved<=current||approved>requested||approved<usage) throw new InternalServerErrorException('INVALID_APPROVED_LIMIT');
    return {...common,decision:'APPROVE',approvedLimit:approved.toString(),notes:reviewText(proposal.notes,false)};
  }
  if(proposal.decision==='REJECT') return {...common,decision:'REJECT',reason:reviewText(proposal.reason,true)!};
  throw new InternalServerErrorException('INVALID_REVIEW_DECISION');
}
