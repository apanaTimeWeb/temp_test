// RESPONSIBILITY: Transactional write SQL repository with FOR UPDATE, state machine, guards, audit, and outbox.
// FLOW: ManagerMembersEnquiriesService -> ManagerMembersEnquiriesRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES,
  MANAGER_MEMBERS_ENQUIRIES_EVENTS,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import {
  ManagerMembersEnquiriesConflictException,
  ManagerMembersEnquiriesForbiddenException,
  ManagerMembersEnquiriesNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';
import { recordEnquiryAuditAndOutbox } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-audit.helper.js';
import {
  assertEnquiryPhoneAllowed,
  assertEnquiryTransitionAllowed,
  assertFollowUpAllowed,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-checks.helper.js';
import { ManagerMembersEnquiriesRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import type {
  ManagerEnquiryActorContext,
  ManagerEnquiryCreateInput,
  ManagerEnquiryFollowUpInput,
  ManagerEnquiryStatusInput,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-types/manager-members-enquiries.types.js';

/** [Scope: TENANT_DB] manager-members-enquiries.repository implementation. */
@Injectable()
export class ManagerMembersEnquiriesRepository extends ManagerMembersEnquiriesRepositoryBase {
  async createEnquiry(
    manager: EntityManager, libraryId: string, input: ManagerEnquiryCreateInput, actor: ManagerEnquiryActorContext = {},
  ): Promise<ManagerEnquiryDomain> {
    const resolvedBranchId = input.branchId ?? (await this.getBranchContext(manager, libraryId, actor)).branchId;
    if (!resolvedBranchId) throw new ManagerMembersEnquiriesNotFoundException('No active branch found for enquiry');
    if (actor.actorBranchId && resolvedBranchId !== actor.actorBranchId) throw new ManagerMembersEnquiriesForbiddenException('Cross-branch access denied');
    if (!(await this.branchBelongsToLibrary(manager, libraryId, resolvedBranchId))) throw new ManagerMembersEnquiriesNotFoundException('Branch not found');
    await assertEnquiryPhoneAllowed(manager, libraryId, resolvedBranchId, input.phone);
    const id = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_enquiries (id, library_id, branch_id, name, phone, preferred_shift, source, handled_by, status, notes, enquiry_date)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, 'NEW', $9, $10::date)`,
      [id, libraryId, resolvedBranchId, input.name, input.phone, input.preferredShift, input.source, input.handledBy, input.notes, input.businessDate],
    );
    await recordEnquiryAuditAndOutbox(manager, {
      actor, libraryId, resourceType: MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES.ENQUIRY, resourceId: id, operation: MANAGER_MEMBERS_ENQUIRIES_EVENTS.CREATED, detail: 'CRM enquiry created',
      oldValue: {}, newValue: { branchId: resolvedBranchId, status: 'NEW', source: input.source, enquiryDate: input.businessDate },
      outboxEvents: [{ eventType: MANAGER_MEMBERS_ENQUIRIES_EVENTS.CREATED, aggregateId: id, payload: { enquiryId: id, branchId: resolvedBranchId, status: 'NEW', enquiryDate: input.businessDate } }],
    });
    return this.getEnquiryById(manager, libraryId, id, actor);
  }

  async addFollowUp(
    manager: EntityManager, libraryId: string, enquiryId: string, input: ManagerEnquiryFollowUpInput, actor: ManagerEnquiryActorContext = {},
  ): Promise<ManagerEnquiryDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_enquiries WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, enquiryId],
    )) as Array<{ id: string; branch_id: string; status: string }>;
    const row = existing[0];
    if (!row) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) throw new ManagerMembersEnquiriesForbiddenException('Cross-branch access denied');
    await assertFollowUpAllowed(manager, libraryId, row.branch_id, enquiryId, row.status);
    const followUpId = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_enquiry_follow_ups (id, library_id, branch_id, enquiry_id, follow_up_date, by_staff_name, remark)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6, $7)`,
      [followUpId, libraryId, row.branch_id, enquiryId, input.date, input.byStaffName, input.remark],
    );
    const outboxEvents: Array<{ eventType: string; aggregateId: string; payload: Record<string, unknown> }> = [{
      eventType: MANAGER_MEMBERS_ENQUIRIES_EVENTS.FOLLOW_UP_ADDED, aggregateId: enquiryId,
      payload: { enquiryId, followUpId, branchId: row.branch_id, followUpDate: input.date },
    }];
    let nextStatus = row.status;
    if (row.status === 'NEW') {
      nextStatus = 'FOLLOW_UP';
      await manager.query(
        `UPDATE public.admin_enquiries SET status = 'FOLLOW_UP', revision = revision + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, row.branch_id, enquiryId],
      );
      outboxEvents.push({
        eventType: MANAGER_MEMBERS_ENQUIRIES_EVENTS.STATUS_UPDATED, aggregateId: enquiryId,
        payload: { enquiryId, branchId: row.branch_id, previousStatus: row.status, status: nextStatus },
      });
    }
    await recordEnquiryAuditAndOutbox(manager, {
      actor, libraryId, resourceType: MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES.ENQUIRY, resourceId: enquiryId, operation: MANAGER_MEMBERS_ENQUIRIES_EVENTS.FOLLOW_UP_ADDED, detail: 'CRM enquiry follow-up added',
      oldValue: { status: row.status }, newValue: { followUpId, followUpDate: input.date, status: nextStatus }, outboxEvents,
    });
    return this.getEnquiryById(manager, libraryId, enquiryId, actor);
  }

  async updateStatus(
    manager: EntityManager, libraryId: string, enquiryId: string, input: ManagerEnquiryStatusInput, actor: ManagerEnquiryActorContext = {},
  ): Promise<ManagerEnquiryDomain> {
    const existing = (await manager.query(
      `SELECT id, branch_id, status, lost_reason FROM public.admin_enquiries WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, enquiryId],
    )) as Array<{ id: string; branch_id: string; status: string; lost_reason: string | null }>;
    const row = existing[0];
    if (!row) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) throw new ManagerMembersEnquiriesForbiddenException('Cross-branch access denied');
    assertEnquiryTransitionAllowed(row.status, input.status);
    await manager.query(
      `UPDATE public.admin_enquiries SET status = $4::varchar, lost_reason = CASE WHEN $4::varchar = 'LOST' THEN COALESCE($5::varchar, lost_reason) ELSE NULL END,
          revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, row.branch_id, enquiryId, input.status, input.reason],
    );
    await recordEnquiryAuditAndOutbox(manager, {
      actor, libraryId, resourceType: MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES.ENQUIRY, resourceId: enquiryId, operation: MANAGER_MEMBERS_ENQUIRIES_EVENTS.STATUS_UPDATED, detail: 'CRM enquiry status updated',
      oldValue: { status: row.status, lostReason: row.lost_reason },
      newValue: { status: input.status, lostReason: input.status === 'LOST' ? (input.reason ?? row.lost_reason) : null },
      outboxEvents: [{ eventType: MANAGER_MEMBERS_ENQUIRIES_EVENTS.STATUS_UPDATED, aggregateId: enquiryId, payload: { enquiryId, branchId: row.branch_id, previousStatus: row.status, status: input.status } }],
    });
    return this.getEnquiryById(manager, libraryId, enquiryId, actor);
  }

  async softDeleteEnquiries(
    manager: EntityManager, libraryId: string, ids: string[], actor: ManagerEnquiryActorContext = {}, requireFound = false,
  ): Promise<{ deletedIds: string[]; count: number }> {
    const existing = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_enquiries WHERE library_id = $1::uuid AND id = ANY($2::uuid[]) AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, ids],
    )) as Array<{ id: string; branch_id: string; status?: string }>;
    if (actor.actorBranchId && existing.some((r) => r.branch_id !== actor.actorBranchId)) throw new ManagerMembersEnquiriesForbiddenException('Cross-branch access denied');
    if (existing.some((r) => String(r.status ?? '').toUpperCase() === 'CONVERTED')) throw new ManagerMembersEnquiriesConflictException('Converted enquiries cannot be deleted');
    const params: unknown[] = actor.actorBranchId ? [libraryId, ids, actor.actorBranchId] : [libraryId, ids];
    const branchFilter = actor.actorBranchId ? ' AND branch_id = $3::uuid' : '';
    const rawRows: unknown = await manager.query(
      `UPDATE public.admin_enquiries SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = ANY($2::uuid[])${branchFilter} AND deleted_at IS NULL RETURNING id`,
      params,
    );
    const rows = (Array.isArray(rawRows) && Array.isArray(rawRows[0]) ? rawRows[0] : Array.isArray(rawRows) ? rawRows : []) as Array<{ id?: string }>;
    const deletedIds = rows.map((r) => r?.id).filter((id): id is string => typeof id === 'string' && id.length > 0);
    if (deletedIds.length === 0) {
      if (requireFound) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');
      return { deletedIds: [], count: 0 };
    }
    const fuParams: unknown[] = actor.actorBranchId ? [libraryId, deletedIds, actor.actorBranchId] : [libraryId, deletedIds];
    await manager.query(
      `UPDATE public.admin_enquiry_follow_ups SET deleted_at = NOW(), revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND enquiry_id = ANY($2::uuid[])${branchFilter} AND deleted_at IS NULL`,
      fuParams,
    );
    await recordEnquiryAuditAndOutbox(manager, {
      actor, libraryId, resourceType: MANAGER_MEMBERS_ENQUIRIES_AUDIT_RESOURCE_TYPES.ENQUIRY, resourceId: deletedIds[0], operation: MANAGER_MEMBERS_ENQUIRIES_EVENTS.DELETED,
      detail: `Soft-deleted ${String(deletedIds.length)} CRM enquiry record(s)`, oldValue: { deletedIds }, newValue: { deletedCount: deletedIds.length },
      outboxEvents: deletedIds.map((deletedId) => ({ eventType: MANAGER_MEMBERS_ENQUIRIES_EVENTS.DELETED, aggregateId: deletedId, payload: { enquiryId: deletedId, branchId: existing.find((r) => r.id === deletedId)?.branch_id ?? null } })),
    });
    return { deletedIds, count: deletedIds.length };
  }
}
