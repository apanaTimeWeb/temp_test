// RESPONSIBILITY: Authorized quota review preparation; no transaction, charge or persistence activation.
// FLOW: controller/service callers -> SuperadminUsageQuotaRequestsReviewPreparationService -> QuotaReviewReadPort

import { InternalServerErrorException } from '@nestjs/common';

import {previewQuotaReview,type PendingQuotaSnapshot,type AuthoritativeQuotaSnapshot,type ReviewProposal,type ReviewPreview} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-domain/superadmin-usage-quota-requests-review-preview.domain.js';
import {quotaResources} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-domain/superadmin-usage-quota-requests-candidate.domain.js';

export interface QuotaReviewReadPort {
  authorize(libraryId:string,requestId:string,decision:ReviewProposal['decision']):Promise<{libraryId:string;actorId:string}|null>;
  readPending(libraryId:string,requestId:string):Promise<PendingQuotaSnapshot|null>;
  readQuota(libraryId:string,resourceType:string):Promise<AuthoritativeQuotaSnapshot|null>;
}
/**
 * superadmin-usage-quota-requests-review-preparation.service implementation.
 */
export class SuperadminUsageQuotaRequestsReviewPreparationService {
  constructor(private readonly port:QuotaReviewReadPort) {}
  /**
   * @description Executes prepare operation.
   * @returns Promise resolving to the operation result.
   */
  async prepare(libraryId:string,requestId:string,proposal:ReviewProposal):Promise<ReviewPreview> {
    if(typeof libraryId!=='string'||!libraryId.trim()||typeof requestId!=='string'||!requestId.trim()||!proposal||typeof proposal!=='object') throw new InternalServerErrorException('QUOTA_REVIEW_INPUT_INVALID');
    const decision=proposal.decision;
    if(decision!=='APPROVE'&&decision!=='REJECT') throw new InternalServerErrorException('QUOTA_REVIEW_INPUT_INVALID');
    const input:ReviewProposal=Object.freeze(decision==='APPROVE'?{decision,expectedRevision:proposal.expectedRevision,approvedLimit:proposal.approvedLimit,notes:proposal.notes}:{decision,expectedRevision:proposal.expectedRevision,reason:proposal.reason});
    const auth=await this.port.authorize(libraryId,requestId,decision);
    const actorId=auth?.actorId;
    if(!auth||auth.libraryId!==libraryId||typeof actorId!=='string'||!actorId.trim()) throw new InternalServerErrorException('QUOTA_REVIEW_FORBIDDEN');
    const returned=await this.port.readPending(libraryId,requestId);
    if(!returned) throw new InternalServerErrorException('QUOTA_REQUEST_NOT_FOUND');
    // Do not re-read mutable host objects after an asynchronous lookup.
    const request:PendingQuotaSnapshot=Object.freeze({id:returned.id,libraryId:returned.libraryId,resourceType:returned.resourceType,unit:returned.unit,requestedLimit:returned.requestedLimit,currentLimit:returned.currentLimit,status:returned.status,revision:returned.revision,submittedById:returned.submittedById});
    if(request.libraryId!==libraryId||request.id!==requestId) throw new InternalServerErrorException('QUOTA_REQUEST_NOT_FOUND');
    if(request.submittedById===actorId) throw new InternalServerErrorException('INVALID_REVIEW_ACTOR');
    if(!quotaResources.some(r=>r===request.resourceType)) throw new InternalServerErrorException('QUOTA_SCOPE_MISMATCH');
    const quota=await this.port.readQuota(libraryId,request.resourceType);
    if(!quota) throw new InternalServerErrorException('QUOTA_SNAPSHOT_UNAVAILABLE');
    const snapshot:AuthoritativeQuotaSnapshot=Object.freeze({libraryId:quota.libraryId,resourceType:quota.resourceType,unit:quota.unit,currentLimit:quota.currentLimit,currentUsage:quota.currentUsage,revision:quota.revision});
    return previewQuotaReview(request,snapshot,actorId,input);
  }
}
