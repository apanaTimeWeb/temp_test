// RESPONSIBILITY: Service orchestrating manager member complaints listing, logging, resolution, audit logs, and outbox events.
// FLOW: ManagerCommunicationComplaintsControllers -> Service -> Read/Write Repos -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_COMPLAINTS_EVENTS,
  MANAGER_COMPLAINTS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import {
  ManagerCommunicationComplaintsConflictException,
  ManagerCommunicationComplaintsDatabaseUnavailableException,
  ManagerCommunicationComplaintsForbiddenException,
  ManagerCommunicationComplaintsNotFoundException,
  ManagerCommunicationComplaintsTransactionFailedException,
  ManagerCommunicationComplaintsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-exceptions/manager-communication-complaints.exceptions.js';
import { recordComplaintAuditAndOutbox } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-audit.helper.js';
import { queueComplaintResolutionWhatsappDispatch } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-whatsapp.helper.js';
import { ManagerCommunicationComplaintsReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-read.repository.js';
import { ManagerCommunicationComplaintsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type {
  CreateManagerComplaintDto,
  ManagerComplaintsQueryDto,
  ResolveManagerComplaintDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import type {
  ManagerComplaintActorContext,
  ManagerComplaintKpisResult,
  ManagerComplaintMemberOption,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-types/manager-communication-complaints.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

/**
 * Orchestrates tenant/branch-scoped complaint lifecycle with anonymous masking, audit trail, and registered outbox events.
 */
@Injectable()
export class ManagerCommunicationComplaintsService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: ManagerCommunicationComplaintsReadRepository,
    private readonly repository: ManagerCommunicationComplaintsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerCommunicationComplaintsValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerCommunicationComplaintsDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerComplaintActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerCommunicationComplaintsForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '23505') throw new ManagerCommunicationComplaintsConflictException('Duplicate complaint conflict.');
    if (code === '22P02' || code === '22001' || code === '23503' || code === '23514') {
      throw new ManagerCommunicationComplaintsValidationException('Invalid input or constraint violation.');
    }
    throw new ManagerCommunicationComplaintsTransactionFailedException();
  }

  /**
   * Lists paginated complaints scoped to verified JWT libraryId and branch scope.
   */
  async listComplaints(libraryId: string | undefined, query: ManagerComplaintsQueryDto, actor?: ManagerComplaintActorContext): Promise<ApiSuccess<ManagerCommunicationComplaintDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const ds = this.assertDb();
    try {
      const result = await this.readRepository.listComplaints(ds.manager, validLibraryId, {
        branchId: validBranchId,
        status: query.status,
        category: query.category?.trim() || undefined,
        search: query.search?.trim() || undefined,
        page: query.page,
        limit: query.limit,
      });
      return { success: true, message: MANAGER_COMPLAINTS_MESSAGES.LISTED, data: result.items, meta: buildPaginationMeta(result.total, result.page, result.limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Returns SQL-aggregated complaint KPI counts scoped strictly to verified JWT libraryId and branch scope.
   */
  async getKpis(
    libraryId: string | undefined,
    branchId?: string,
    actor?: ManagerComplaintActorContext,
  ): Promise<ApiSuccess<ManagerComplaintKpisResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const data = await this.readRepository.getKpis(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: MANAGER_COMPLAINTS_MESSAGES.KPIS_RETRIEVED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically creates a complaint and emits redacted audit + COMMUNICATION.COMPLAINT.SUBMITTED outbox event.
   */
  async createComplaint(libraryId: string | undefined, dto: CreateManagerComplaintDto, actor?: ManagerComplaintActorContext): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const scopedBranchId = this.resolveBranchId(dto.branchId, actor);
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const created = await this.repository.createComplaint(em, validLibraryId, dto, scopedBranchId);
        await recordComplaintAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: created.branchId, actorId: validActorId, actorRole, requestId,
          operation: MANAGER_COMPLAINTS_EVENTS.SUBMITTED, eventType: MANAGER_COMPLAINTS_EVENTS.SUBMITTED, complaintId: created.id,
          oldValue: null,
          newValue: { anonymous: created.anonymous, category: created.category, priority: created.priority, status: created.status, branchId: created.branchId },
          detail: `Complaint submitted (${created.id})`,
        });
        return created;
      });
      return { success: true, message: MANAGER_COMPLAINTS_MESSAGES.CREATED, data, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically updates/resolves/escalates a complaint and emits redacted audit + COMMUNICATION.COMPLAINT.STATUS_UPDATED outbox event.
   */
  async resolveComplaint(libraryId: string | undefined, id: string, dto: ResolveManagerComplaintDto, actor?: ManagerComplaintActorContext): Promise<ApiSuccess<ManagerCommunicationComplaintDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const isOrgAdmin = !jwtBranchId && Boolean(actor?.roles?.some((r) => r.toUpperCase() === 'ADMIN' || r.toUpperCase() === 'SUPERADMIN'));
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const today = await this.readRepository.resolveTenantBusinessDate(em, validLibraryId);
        const outcome = await this.repository.resolveComplaint(em, validLibraryId, validId, dto, validActorId, today, jwtBranchId, isOrgAdmin);
        const notifyWhatsAppRequested = Boolean(dto.notifyStudent && dto.status === 'RESOLVED' && !outcome.complaint.anonymous);
        let whatsappLogId: string | null = null;
        if (notifyWhatsAppRequested && outcome.internalStudentPhone) {
          const noteSuffix = outcome.complaint.resolvedNote ? ` Note: ${outcome.complaint.resolvedNote}` : '';
          const msg = `Hello ${outcome.internalStudentName || 'Member'}, your complaint (${outcome.complaint.subject}) has been resolved.${noteSuffix}`;
          whatsappLogId = await queueComplaintResolutionWhatsappDispatch(em, {
            libraryId: validLibraryId,
            branchId: outcome.complaint.branchId,
            complaintId: outcome.complaint.id,
            memberId: outcome.internalMemberId ?? null,
            recipientPhone: outcome.internalStudentPhone,
            messageContent: msg,
            actorId: validActorId,
            requestId,
          });
        }
        await recordComplaintAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: outcome.complaint.branchId, actorId: validActorId, actorRole, requestId,
          operation: MANAGER_COMPLAINTS_EVENTS.STATUS_UPDATED, eventType: MANAGER_COMPLAINTS_EVENTS.STATUS_UPDATED, complaintId: outcome.complaint.id,
          oldValue: {
            status: outcome.previousStatus,
            isEscalatedToHq: outcome.previousIsEscalatedToHq ?? false,
            resolvedBy: outcome.previousResolvedBy ?? null,
            resolvedDate: outcome.previousResolvedDate ?? null,
            resolvedNote: outcome.previousResolvedNote ?? null,
          },
          newValue: {
            status: outcome.complaint.status,
            isEscalatedToHq: outcome.complaint.isEscalatedToHq,
            resolvedBy: outcome.complaint.resolvedBy,
            resolvedDate: outcome.complaint.resolvedDate,
            resolvedNote: outcome.complaint.resolvedNote,
            anonymous: outcome.complaint.anonymous,
            ...(notifyWhatsAppRequested ? { notifyWhatsAppRequested: true, whatsappQueued: Boolean(whatsappLogId) } : {}),
            ...(whatsappLogId ? { whatsappLogId } : {}),
          },
          detail: `Complaint status updated to ${outcome.complaint.status}`,
        });
        return outcome.complaint;
      });
      return { success: true, message: MANAGER_COMPLAINTS_MESSAGES.UPDATED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Returns unmasked contact phone for a single non-anonymous complaint on explicit WhatsApp dispatch (strict RBAC/tenant/branch scope).
   */
  async getComplaintContact(
    libraryId: string | undefined,
    id: string,
    actor?: ManagerComplaintActorContext,
  ): Promise<ApiSuccess<{ id: string; studentPhone: string | null }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const contact = await this.readRepository.findContactById(ds.manager, validLibraryId, validId, jwtBranchId);
      if (!contact) throw new ManagerCommunicationComplaintsNotFoundException('Complaint not found in tenant/branch scope.');
      return { success: true, message: MANAGER_COMPLAINTS_MESSAGES.LISTED, data: contact, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Lists branch-scoped member options for logging complaints.
   */
  async listMemberOptions(
    libraryId: string | undefined,
    branchId?: string,
    actor?: ManagerComplaintActorContext,
    search?: string,
    limit?: number,
  ): Promise<ApiSuccess<ManagerComplaintMemberOption[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const data = await this.readRepository.listMemberOptions(ds.manager, validLibraryId, validBranchId, search, limit);
      return { success: true, message: MANAGER_COMPLAINTS_MESSAGES.MEMBER_OPTIONS_LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }
}
