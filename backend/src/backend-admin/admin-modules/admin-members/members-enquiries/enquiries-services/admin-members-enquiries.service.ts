// RESPONSIBILITY: Service orchestrating CRM enquiries, follow-ups, locks, audit logs, and outbox events.
// FLOW: controllers -> AdminMembersEnquiriesService -> AdminMembersEnquiriesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_MEMBERS_ENQUIRIES_EVENTS,
  ADMIN_MEMBERS_ENQUIRIES_MESSAGES,
  ENQUIRY_UUID_RE,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-constants/admin-members-enquiries.constants.js';
import {
  AdminMembersEnquiryCreateDto,
  AdminMembersEnquiryFollowUpDto,
  AdminMembersEnquiryStatusUpdateDto,
  AdminMembersEnquiryUpdateDto,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-dto/admin-members-enquiries.dto.js';
import {
  AdminMembersEnquiriesConflictException,
  AdminMembersEnquiriesDatabaseUnavailableException,
  AdminMembersEnquiriesNotFoundException,
  AdminMembersEnquiriesTransactionFailedException,
  AdminMembersEnquiriesUnauthorizedException,
  AdminMembersEnquiriesValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-exceptions/admin-members-enquiries.exceptions.js';
import { isValidEnquiryCalendarDate } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';
import { AdminMembersEnquiriesRepository } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries.repository.js';
import { assertAdminEnquiryPhoneAllowed, autoTransitionNewEnquiryOnFollowUp } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-services/admin-members-enquiries-followup.helper.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';
import type {
  AdminEnquiryActorContext,
  AdminEnquiryShiftOption,
  AdminEnquiryStaffOption,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-types/admin-members-enquiries.types.js';

@Injectable()
export class AdminMembersEnquiriesService {
  private readonly logger = new Logger(AdminMembersEnquiriesService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersEnquiriesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ENQUIRY_UUID_RE.test(t)) {
      throw new AdminMembersEnquiriesValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminEnquiryActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ENQUIRY_UUID_RE.test(actorId)) throw new AdminMembersEnquiriesUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersEnquiriesDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersEnquiriesValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminMembersEnquiriesValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }
    return dto;
  }

  private assertCalendarDate(raw: string, field: string): string {
    const t = raw.trim();
    if (!isValidEnquiryCalendarDate(t)) throw new AdminMembersEnquiriesValidationException(`Invalid ${field}; expected YYYY-MM-DD`);
    return t;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { name?: unknown; code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    const errName = err instanceof Error ? err.name : typeof rec.name === 'string' ? rec.name : 'UnknownError';
    this.logger.error(`MEMBERS_ENQUIRIES_DB_ERROR name=${errName} pgCode=${code || 'none'}`);
    if (code === '23505') throw new AdminMembersEnquiriesConflictException('Enquiry record conflict');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminMembersEnquiriesValidationException('Invalid enquiry data reference or constraint');
    throw new AdminMembersEnquiriesTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.repository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }
  async listEnquiries(libraryId?: string, branchId?: string, status?: string, page?: number, limit?: number, search?: string): Promise<ApiSuccess<AdminMembersEnquiryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    try {
      const { items, total } = await this.repository.listByLibraryId(this.assertDb().manager, { libraryId: validLibraryId, branchId: validBranchId, status: status?.trim().toUpperCase() || undefined, page: safePage, limit: safeLimit, search: search?.trim() || undefined });
      return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }
  async getEnquiry(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      const item = await this.repository.findById(this.assertDb().manager, validLibraryId, validId, validBranchId);
      if (!item) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
      return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.RETRIEVED, data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Creates a new enquiry lead atomically with branch ownership check, audit trail, and outbox event. */
  async createEnquiry(libraryId: string | undefined, rawInput: unknown, actor?: AdminEnquiryActorContext): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersEnquiryCreateDto, rawInput);
    if (!dto.name.trim()) throw new AdminMembersEnquiriesValidationException('Name must not be blank');
    const enquiryDate = dto.enquiryDate ? this.assertCalendarDate(dto.enquiryDate, 'enquiryDate') : null;
    const branchId = dto.branchId.toLowerCase();
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.repository.branchExists(manager, validLibraryId, branchId))) throw new AdminMembersEnquiriesNotFoundException('Branch not found');
        const cleanPhone = dto.phone.replace(/\s+/g, '');
        await assertAdminEnquiryPhoneAllowed(manager, validLibraryId, branchId, cleanPhone);
        const created = await this.repository.createEnquiry(manager, {
          libraryId: validLibraryId, branchId, name: dto.name.trim(), phone: cleanPhone,
          preferredShift: dto.preferredShift?.trim() || null, source: dto.source?.trim() || null,
          handledBy: dto.handledBy?.trim() || null, notes: dto.notes?.trim() || null, enquiryDate,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_ENQUIRIES_EVENTS.CREATED,
          resourceType: 'admin_enquiry', resourceId: created.id, requestId, oldValue: null,
          newValue: { status: created.status, branchId: created.branchId },
          payload: { libraryId: validLibraryId, branchId: created.branchId, enquiryId: created.id, status: created.status },
        });
        return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates enquiry profile fields under FOR UPDATE lock with audit and outbox. */
  async updateEnquiry(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminEnquiryActorContext): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersEnquiryUpdateDto, rawInput);
    if (dto.name !== undefined && !dto.name.trim()) throw new AdminMembersEnquiriesValidationException('Name must not be blank');
    const enquiryDate = dto.enquiryDate ? this.assertCalendarDate(dto.enquiryDate, 'enquiryDate') : undefined;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        // OPS-13: Block mutating core fields of terminal CONVERTED or LOST enquiries.
        const currentStatus = String(existing.status ?? '').toUpperCase();
        const mutatesCoreField =
          dto.name !== undefined ||
          dto.phone !== undefined ||
          dto.preferredShift !== undefined ||
          dto.source !== undefined ||
          dto.handledBy !== undefined ||
          dto.enquiryDate !== undefined;
        if ((currentStatus === 'CONVERTED' || currentStatus === 'LOST') && mutatesCoreField) {
          throw new AdminMembersEnquiriesValidationException(`Cannot modify core fields of a ${currentStatus} enquiry`);
        }
        if (dto.phone !== undefined) {
          await assertAdminEnquiryPhoneAllowed(manager, validLibraryId, existing.branch_id, dto.phone.replace(/\s+/g, ''), validId);
        }
        const updated = await this.repository.updateEnquiry(manager, validLibraryId, validId, {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}), ...(dto.phone !== undefined ? { phone: dto.phone.replace(/\s+/g, '') } : {}),
          ...(dto.preferredShift !== undefined ? { preferredShift: dto.preferredShift.trim() || null } : {}), ...(dto.source !== undefined ? { source: dto.source.trim() || null } : {}),
          ...(dto.handledBy !== undefined ? { handledBy: dto.handledBy.trim() || null } : {}), ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
          ...(enquiryDate !== undefined ? { enquiryDate } : {}),
        }, validBranchId);
        if (!updated) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_ENQUIRIES_EVENTS.UPDATED, resourceType: 'admin_enquiry', resourceId: updated.id, requestId,
          oldValue: { name: existing.name, phone: existing.phone, preferredShift: existing.preferred_shift }, newValue: { name: updated.name, phone: updated.phone, preferredShift: updated.preferredShift },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, enquiryId: updated.id },
        });
        return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) { this.mapPgError(err); }
  }

  /** Soft-deletes an enquiry under FOR UPDATE lock with audit trail and outbox event. */
  async deleteEnquiry(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminEnquiryActorContext): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        if (String(existing.status ?? '').toUpperCase() === 'CONVERTED') {
          throw new AdminMembersEnquiriesValidationException('Converted enquiries cannot be deleted');
        }
        if (!(await this.repository.softDeleteEnquiry(manager, validLibraryId, validId, validBranchId))) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_ENQUIRIES_EVENTS.DELETED, resourceType: 'admin_enquiry', resourceId: validId, requestId,
          oldValue: { status: existing.status, name: existing.name }, newValue: { deleted: true }, payload: { libraryId: validLibraryId, branchId: existing.branch_id, enquiryId: validId },
        });
        return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.DELETED, data: { deleted: true }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) { this.mapPgError(err); }
  }

  /** Updates enquiry status under FOR UPDATE lock with member ownership verification, audit, and outbox. */
  async updateStatus(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminEnquiryActorContext): Promise<ApiSuccess<AdminMembersEnquiryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersEnquiryStatusUpdateDto, rawInput);
    const convertedMemberId = dto.convertedMemberId?.toLowerCase() ?? null;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        const prevStatus = String(existing.status ?? '').toUpperCase();
        if (prevStatus === 'CONVERTED' && dto.status !== 'CONVERTED') {
          throw new AdminMembersEnquiriesValidationException('Converted enquiries cannot be transitioned to another status');
        }
        if (dto.status === 'CONVERTED' && (prevStatus === 'CONVERTED' || prevStatus === 'LOST')) {
          throw new AdminMembersEnquiriesValidationException(`Cannot convert an enquiry that is already ${prevStatus}`);
        }
        if (dto.status === 'CONVERTED' && !convertedMemberId) {
          throw new AdminMembersEnquiriesConflictException('Enquiries can only be marked CONVERTED with a valid convertedMemberId or through New Admission');
        }
        if (convertedMemberId && !(await this.repository.memberExists(manager, validLibraryId, convertedMemberId))) {
          throw new AdminMembersEnquiriesNotFoundException('Converted member not found in tenant');
        }
        const updated = await this.repository.updateStatus(manager, validLibraryId, validId, dto.status, dto.lostReason?.trim() || null, convertedMemberId, validBranchId);
        if (!updated) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_ENQUIRIES_EVENTS.STATUS_UPDATED,
          resourceType: 'admin_enquiry', resourceId: updated.id, requestId,
          oldValue: { status: existing.status, lostReason: existing.lost_reason },
          newValue: { status: updated.status, lostReason: updated.lostReason, convertedMemberId: updated.convertedMemberId },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, enquiryId: updated.id, status: updated.status },
        });
        return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.STATUS_UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Appends a follow-up entry under FOR UPDATE lock with audit trail and outbox event. */
  async addFollowUp(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminEnquiryActorContext): Promise<ApiSuccess<AdminMembersEnquiryFollowUpDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'enquiryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersEnquiryFollowUpDto, rawInput);
    const followUpDate = this.assertCalendarDate(dto.followUpDate, 'followUpDate');
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        const followUpStatus = String(existing.status ?? '').toUpperCase();
        if (followUpStatus === 'CONVERTED' || followUpStatus === 'LOST') {
          throw new AdminMembersEnquiriesValidationException(`Cannot add follow-up to a ${followUpStatus} enquiry`);
        }
        const followUp = await this.repository.addFollowUp(manager, validLibraryId, validId, { followUpDate, remark: dto.remark.trim(), byStaff: dto.byStaff.trim() }, validBranchId);
        if (!followUp) throw new AdminMembersEnquiriesNotFoundException('Enquiry not found');
        await autoTransitionNewEnquiryOnFollowUp({ manager, repository: this.repository, libraryId: validLibraryId, enquiryId: validId, currentStatus: existing.status, branchId: validBranchId, actorId, actorRole, requestId, emitAuditAndOutbox: (m, p) => this.emitAuditAndOutbox(m, p) });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_ENQUIRIES_EVENTS.FOLLOW_UP_ADDED,
          resourceType: 'admin_enquiry_follow_up', resourceId: followUp.id, requestId, oldValue: null,
          newValue: { enquiryId: validId, followUpDate, byStaff: followUp.byStaff },
          payload: { libraryId: validLibraryId, branchId: existing.branch_id, enquiryId: validId, followUpId: followUp.id },
        });
        return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.FOLLOW_UP_ADDED, data: followUp, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists active staff counselors for CRM enquiry assignment. */
  async listStaffOptions(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminEnquiryStaffOption[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listStaffOptions(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.STAFF_LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Lists active shift options for CRM enquiry intake. */
  async listShiftOptions(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminEnquiryShiftOption[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      const items = await this.repository.listShiftOptions(this.assertDb().manager, validLibraryId, validBranchId);
      return { success: true, message: ADMIN_MEMBERS_ENQUIRIES_MESSAGES.SHIFTS_LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }
}
