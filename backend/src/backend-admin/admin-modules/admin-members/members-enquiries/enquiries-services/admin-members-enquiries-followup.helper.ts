// RESPONSIBILITY: Local helper auto-transitioning NEW enquiries to FOLLOW_UP when a follow-up is logged (AD-U16-B11).
// FLOW: AdminMembersEnquiriesService.addFollowUp -> autoTransitionNewEnquiryOnFollowUp -> repository

import { ADMIN_MEMBERS_ENQUIRIES_EVENTS } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';
import { AdminMembersEnquiriesConflictException } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-exceptions/admin-members-enquiries.exceptions.js';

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

/** Rejects blacklisted phones and duplicate open enquiries in the same branch (parity with Manager enquiries). */
export async function assertAdminEnquiryPhoneAllowed(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  phone: string,
  excludeEnquiryId?: string,
): Promise<void> {
  const digits = phone.replace(/\D/g, '').slice(-10);
  const banRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_blacklist_entries
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
        AND (ban_valid_until IS NULL OR ban_valid_until >= (NOW() AT TIME ZONE COALESCE(
          (SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
          'Asia/Kolkata'))::date)
        AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, branchId, digits],
  )) as Array<{ id: string }>;
  if (banRows[0]) {
    throw new AdminMembersEnquiriesConflictException('Phone number belongs to a blacklisted entry');
  }
  const dupRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_enquiries
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
        AND status::text IN ('NEW', 'FOLLOW_UP', 'VISITED')
        AND ($4::uuid IS NULL OR id <> $4::uuid)
        AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $3 LIMIT 1`,
    [libraryId, branchId, digits, excludeEnquiryId ?? null],
  )) as Array<{ id: string }>;
  if (dupRows[0]) {
    throw new AdminMembersEnquiriesConflictException('An active open enquiry already exists for this phone number');
  }
}
