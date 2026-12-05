// RESPONSIBILITY: Authorized quota review preparation; no transaction, charge or persistence activation.
import {previewQuotaReview,type PendingQuotaSnapshot,type AuthoritativeQuotaSnapshot,type ReviewProposal,type ReviewPreview} from '../quota-requests-domain/superadmin-usage-quota-requests-review-preview.domain.ts';
export interface QuotaReviewReadPort {
  authorize(libraryId:string,requestId:string,decision:ReviewProposal['decision']):Promise<{libraryId:string;actorId:string}|null>;
  readPending(libraryId:string,requestId:string):Promise<PendingQuotaSnapshot|null>;
  readQuota(libraryId:string,resourceType:string):Promise<AuthoritativeQuotaSnapshot|null>;
}
export class SuperadminUsageQuotaRequestsReviewPreparationService {
  constructor(private readonly port:QuotaReviewReadPort) {}
  async prepare(libraryId:string,requestId:string,proposal:ReviewProposal):Promise<ReviewPreview> {
    if(!libraryId||!requestId||(proposal.decision!=='APPROVE'&&proposal.decision!=='REJECT')) throw Error('QUOTA_REVIEW_INPUT_INVALID');
    const decision=proposal.decision;
    const input:ReviewProposal=decision==='APPROVE'?{decision,expectedRevision:proposal.expectedRevision,approvedLimit:proposal.approvedLimit,notes:proposal.notes}:{decision,expectedRevision:proposal.expectedRevision,reason:proposal.reason};
    const auth=await this.port.authorize(libraryId,requestId,decision);
    if(!auth||auth.libraryId!==libraryId||!auth.actorId) throw Error('QUOTA_REVIEW_FORBIDDEN');
    const request=await this.port.readPending(libraryId,requestId);
    if(!request||request.libraryId!==libraryId||request.id!==requestId) throw Error('QUOTA_REQUEST_NOT_FOUND');
    const quota=await this.port.readQuota(libraryId,request.resourceType);
    if(!quota) throw Error('QUOTA_SNAPSHOT_UNAVAILABLE');
    return previewQuotaReview(request,quota,auth.actorId,input);
  }
}
