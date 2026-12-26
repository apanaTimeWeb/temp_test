// RESPONSIBILITY: Service orchestrating complaint listing, submission, resolution, audit_logs, and outbox_events.
// FLOW: controllers -> AdminCommunicationComplaintsService -> DataSource | AdminCommunicationComplaintsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_COMMUNICATION_COMPLAINTS_EVENTS,
  ADMIN_COMMUNICATION_COMPLAINTS_MESSAGES,
  ADMIN_COMMUNICATION_COMPLAINTS_UUID_RE,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-constants/admin-communication-complaints.constants.js';
import {
  AdminCommunicationComplaintCreateDto,
  AdminCommunicationComplaintUpdateStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-dto/admin-communication-complaints.dto.js';
import {
  AdminCommunicationComplaintsConflictException,
  AdminCommunicationComplaintsDatabaseUnavailableException,
  AdminCommunicationComplaintsNotFoundException,
  AdminCommunicationComplaintsTransactionFailedException,
  AdminCommunicationComplaintsUnauthorizedException,
  AdminCommunicationComplaintsValidationException,
  type AdminComplaintFieldError,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-exceptions/admin-communication-complaints.exceptions.js';
import {
  AdminComplaintPriority,
  AdminComplaintStatus,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints-complaint.entity.js';
import { AdminCommunicationComplaintsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminCommunicationComplaintDomain,
  AdminComplaintPriorityType,
  AdminComplaintStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

export interface AdminComplaintActorMeta {
  readonly actorId?: string;
  readonly actorRole?: string;
}

function flattenErrors(errors: ValidationError[], prefix = ''): AdminComplaintFieldError[] {
  const out: AdminComplaintFieldError[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) {
      for (const message of Object.values(err.constraints)) out.push({ field, message });
    }
    if (err.children && err.children.length > 0) out.push(...flattenErrors(err.children, field));
  }
  return out;
}

/** Orchestrates tenant-scoped complaint workflows with atomic audit/outbox persistence. */
@Injectable()
export class AdminCommunicationComplaintsService {
  private readonly logger = new Logger(AdminCommunicationComplaintsService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationComplaintsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_COMMUNICATION_COMPLAINTS_UUID_RE.test(t)) {
      throw new AdminCommunicationComplaintsValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminComplaintActorMeta): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_COMMUNICATION_COMPLAINTS_UUID_RE.test(actorId)) {
      throw new AdminCommunicationComplaintsUnauthorizedException('Authenticated actor identity is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminCommunicationComplaintsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private runInTx<T>(ds: DataSource, work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return typeof ds.transaction === 'function' ? ds.transaction(work) : work(ds.manager);
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
      throw new AdminCommunicationComplaintsValidationException('Invalid payload', [{ field: 'body', message: 'Expected JSON object' }]);
    }
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminCommunicationComplaintsValidationException('Validation failed', flattenErrors(errors));
    }
    return dto;
  }

  private handleDbError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const e = err as { code?: string; driverError?: { code?: string } };
    const code = e?.code ?? e?.driverError?.code;
    if (code === '23505') throw new AdminCommunicationComplaintsConflictException('Complaint conflict');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '23503') {
      throw new AdminCommunicationComplaintsValidationException('Invalid input value or reference');
    }
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error(`COMPLAINTS_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    throw new AdminCommunicationComplaintsTransactionFailedException();
  }

  async listComplaints(
    libraryId?: string,
    branchId?: string,
    status?: AdminComplaintStatusType,
    priority?: AdminComplaintPriorityType,
    escalated?: string,
    page = 1,
    limit = 50,
    search?: string,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const escalatedFlag = escalated === 'true' ? true : escalated === 'false' ? false : undefined;
    const safePage = Number.isSafeInteger(Number(page)) && Number(page) >= 1 ? Number(page) : 1;
    const safeLimit = Number.isSafeInteger(Number(limit)) ? Math.min(100, Math.max(1, Number(limit))) : 50;
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listComplaints(ds.manager, {
        libraryId: validLibraryId,
        branchId: validBranchId,
        status,
        priority,
        escalated: escalatedFlag,
        page: safePage,
        limit: safeLimit,
        search: search?.trim() || undefined,
      });
      return {
        success: true,
        message: ADMIN_COMMUNICATION_COMPLAINTS_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.handleDbError(err);
    }
  }

  async createComplaint(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminComplaintActorMeta,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trustedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationComplaintCreateDto, rawInput);
    const subject = dto.subject.trim();
    const description = dto.description.trim();
    if (!subject || !description) {
      throw new AdminCommunicationComplaintsValidationException('subject and description cannot be blank', [
        { field: !subject ? 'subject' : 'description', message: 'Cannot be blank' },
      ]);
    }
    const anonymous = Boolean(dto.anonymous);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const created = await this.runInTx(ds, async (manager) => {
        if (!(await this.repository.branchBelongsToLibrary(manager, validLibraryId, dto.branchId.toLowerCase()))) {
          throw new AdminCommunicationComplaintsNotFoundException('Referenced branch does not exist for this library');
        }
        const safeMemberId = anonymous ? null : (dto.memberId?.toLowerCase() ?? null);
        if (safeMemberId && typeof this.repository.memberBelongsToBranch === 'function' && !(await this.repository.memberBelongsToBranch(manager, validLibraryId, dto.branchId.toLowerCase(), safeMemberId))) {
          throw new AdminCommunicationComplaintsNotFoundException('Referenced member does not exist in this branch');
        }
        const row = await this.repository.createComplaint(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          memberId: safeMemberId,
          anonymous,
          subject,
          description,
          priority: dto.priority ?? AdminComplaintPriority.MEDIUM,
          category: dto.category?.trim() || null,
          seatNumber: dto.seatNumber?.trim() || null,
          studentName: anonymous ? null : (dto.studentName?.trim() || null),
          studentPhone: anonymous ? null : (dto.studentPhone?.trim() || null),
        });
        await this.repository.insertAuditLog(manager, {
          libraryId: validLibraryId,
          actorId: trustedActor.actorId,
          actorRole: trustedActor.actorRole,
          operation: ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.SUBMITTED,
          resourceId: row.id,
          requestId,
          detail: `Complaint submitted (${row.id})`,
          oldValue: null,
          newValue: { status: row.status, priority: row.priority, anonymous: row.anonymous, branchId: row.branchId, category: row.category },
        });
        await this.repository.insertOutboxEvent(manager, {
          eventType: ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.SUBMITTED,
          aggregateId: row.id,
          libraryId: validLibraryId,
          branchId: row.branchId,
          actorId: trustedActor.actorId,
          requestId,
          payload: { libraryId: validLibraryId, branchId: row.branchId, complaintId: row.id, priority: row.priority, anonymous: row.anonymous, status: row.status, category: row.category },
        });
        return row;
      });
      return { success: true, message: ADMIN_COMMUNICATION_COMPLAINTS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      this.handleDbError(err);
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminComplaintActorMeta,
  ): Promise<ApiSuccess<AdminCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationComplaintUpdateStatusDto, rawInput);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!before) throw new AdminCommunicationComplaintsNotFoundException();
        if (before.status === AdminComplaintStatus.RESOLVED && dto.status === AdminComplaintStatus.RESOLVED) {
          throw new AdminCommunicationComplaintsConflictException('Complaint is already resolved; reopen it before modifying resolution');
        }
        // Server-derived authority: always ignore client-supplied dto.resolvedBy
        const row = await this.repository.updateStatus(manager, validLibraryId, validId, {
          status: dto.status,
          isEscalatedToHq: dto.isEscalatedToHq,
          resolvedBy: dto.status === AdminComplaintStatus.RESOLVED ? trustedActor.actorId : null,
          resolvedNote: dto.status === AdminComplaintStatus.RESOLVED
            ? (dto.resolvedNote === undefined ? undefined : (dto.resolvedNote.trim() || null))
            : null,
        }, validBranchId);
        if (!row) throw new AdminCommunicationComplaintsNotFoundException();
        await this.repository.insertAuditLog(manager, {
          libraryId: validLibraryId,
          actorId: trustedActor.actorId,
          actorRole: trustedActor.actorRole,
          operation: ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.STATUS_UPDATED,
          resourceId: row.id,
          requestId,
          detail: `Complaint status updated to ${row.status}`,
          oldValue: { status: before.status, isEscalatedToHq: before.isEscalatedToHq, resolvedBy: before.resolvedBy, resolvedDate: before.resolvedDate, resolvedNote: before.resolvedNote },
          newValue: { status: row.status, isEscalatedToHq: row.isEscalatedToHq, resolvedBy: row.resolvedBy, resolvedDate: row.resolvedDate, resolvedNote: row.resolvedNote, anonymous: row.anonymous },
        });
        await this.repository.insertOutboxEvent(manager, {
          eventType: ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.STATUS_UPDATED,
          aggregateId: row.id,
          libraryId: validLibraryId,
          branchId: row.branchId,
          actorId: trustedActor.actorId,
          requestId,
          payload: { libraryId: validLibraryId, branchId: row.branchId, complaintId: row.id, status: row.status, isEscalatedToHq: row.isEscalatedToHq, anonymous: row.anonymous, actorId: trustedActor.actorId },
        });
        return row;
      });
      return { success: true, message: ADMIN_COMMUNICATION_COMPLAINTS_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.handleDbError(err);
    }
  }
}
