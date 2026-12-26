// RESPONSIBILITY: Local helper auto-transitioning NEW enquiries to FOLLOW_UP when a follow-up is logged (AD-U16-B11).
// FLOW: AdminMembersEnquiriesService.addFollowUp -> autoTransitionNewEnquiryOnFollowUp -> repository

import { ADMIN_MEMBERS_ENQUIRIES_EVENTS } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersEnquiriesRepository } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries.repository.js';

export interface AutoTransitionParams {
  readonly manager: EntityManager;
  readonly repository: AdminMembersEnquiriesRepository;
  readonly libraryId: string;
  readonly enquiryId: string;
  readonly currentStatus: string;
  readonly branchId?: string;
  readonly actorId: string;
  readonly actorRole: string | null;
  readonly requestId: string;
  readonly emitAuditAndOutbox: (
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ) => Promise<void>;
}

/** Transitions status strictly NEW -> FOLLOW_UP; never overrides FOLLOW_UP/VISITED/CONVERTED/LOST. */
export async function autoTransitionNewEnquiryOnFollowUp(p: AutoTransitionParams): Promise<void> {
  if (p.currentStatus !== 'NEW') return;
  const updated = await p.repository.updateStatus(p.manager, p.libraryId, p.enquiryId, 'FOLLOW_UP', null, null, p.branchId);
  if (!updated) return;
  await p.emitAuditAndOutbox(p.manager, {
    libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole,
    eventType: ADMIN_MEMBERS_ENQUIRIES_EVENTS.STATUS_UPDATED,
    resourceType: 'admin_enquiry', resourceId: updated.id, requestId: p.requestId,
    oldValue: { status: p.currentStatus },
    newValue: { status: updated.status, trigger: 'FOLLOW_UP_ADDED' },
    payload: { libraryId: p.libraryId, branchId: updated.branchId, enquiryId: updated.id, status: updated.status, trigger: 'FOLLOW_UP_ADDED' },
  });
}
