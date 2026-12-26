// RESPONSIBILITY: Service handling member metadata options and renewal reminders with tenant scoping and audit logs (AD-U17-B14).
// FLOW: AdminMembersDirectoryMetadataController -> AdminMembersDirectoryMetadataService -> AdminMembersDirectoryMetadataRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  ADMIN_MEMBERS_DIRECTORY_EVENTS,
  ADMIN_MEMBERS_DIRECTORY_MESSAGES,
  MEMBER_UUID_RE,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';
import {
  AdminMemberMetadataKindQueryDto,
  AdminMemberMetadataOptionCreateDto,
  AdminMemberRenewalReminderCreateDto,
  type MemberMetadataKind,
  type MemberReminderChannel,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory-metadata.dto.js';
import {
  AdminMembersDirectoryConflictException,
  AdminMembersDirectoryDatabaseUnavailableException,
  AdminMembersDirectoryNotFoundException,
  AdminMembersDirectoryTransactionFailedException,
  AdminMembersDirectoryUnauthorizedException,
  AdminMembersDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';
import {
  AdminMembersDirectoryMetadataRepository,
  type AdminMemberMetadataOptionItem,
  type AdminMemberRenewalReminderItem,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMemberActorContext } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

@Injectable()
export class AdminMembersDirectoryMetadataService {
  private readonly logger = new Logger(AdminMembersDirectoryMetadataService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersDirectoryMetadataRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !MEMBER_UUID_RE.test(t)) {
      throw new AdminMembersDirectoryValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminMemberActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !MEMBER_UUID_RE.test(actorId)) {
      throw new AdminMembersDirectoryUnauthorizedException('Authenticated actor ID is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersDirectoryDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminMembersDirectoryValidationException('Invalid request payload');
    }
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminMembersDirectoryValidationException(
        'Validation failed',
        errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })),
      );
    }
    return dto;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { name?: unknown; code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    const errName = err instanceof Error ? err.name : typeof rec.name === 'string' ? rec.name : 'UnknownError';
    this.logger.error(`MEMBERS_METADATA_DB_ERROR name=${errName} pgCode=${code || 'none'}`);
    if (code === '23505') throw new AdminMembersDirectoryConflictException('Metadata option already exists for this kind');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') {
      throw new AdminMembersDirectoryValidationException('Invalid metadata or reminder reference or constraint');
    }
    throw new AdminMembersDirectoryTransactionFailedException();
  }

  /** Lists non-deleted member metadata options scoped by libraryId and optional kind. */
  async listMetadataOptions(libraryId?: string, kind?: string): Promise<ApiSuccess<AdminMemberMetadataOptionItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    let validKind: MemberMetadataKind | undefined;
    if (kind !== undefined && kind !== null && kind !== '') {
      validKind = this.validateDto(AdminMemberMetadataKindQueryDto, { kind }).kind;
    }
    const ds = this.assertDb();
    try {
      const data = await this.repository.listMetadataOptions(ds.manager, validLibraryId, validKind);
      return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.METADATA_OPTIONS_LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a metadata option after CI duplicate check and emits an audit log entry. */
  async createMetadataOption(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminMemberActorContext,
  ): Promise<ApiSuccess<AdminMemberMetadataOptionItem>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMemberMetadataOptionCreateDto, rawInput);
    const trimmedValue = dto.value.trim();
    if (!trimmedValue) throw new AdminMembersDirectoryValidationException('Option value must not be blank');
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (await this.repository.metadataOptionExistsCi(manager, validLibraryId, dto.kind, trimmedValue)) {
          throw new AdminMembersDirectoryConflictException('Metadata option already exists for this kind');
        }
        const created = await this.repository.createMetadataOption(manager, validLibraryId, dto.kind, trimmedValue);
        if (!created) throw new AdminMembersDirectoryTransactionFailedException();
        await this.repository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId, actorRole,
          operation: ADMIN_MEMBERS_DIRECTORY_EVENTS.METADATA_OPTION_CREATED,
          resourceType: 'admin_member_metadata_option', resourceId: created.id, requestId,
          oldValue: null, newValue: { kind: created.kind, value: created.value },
        });
        return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.METADATA_OPTION_CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Soft-deletes a metadata option and emits an audit log entry. */
  async deleteMetadataOption(
    libraryId: string | undefined,
    optionId: string,
    actor?: AdminMemberActorContext,
  ): Promise<ApiSuccess<{ deleted: boolean; id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validOptionId = this.assertUuid(optionId, 'id');
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const deleted = await this.repository.softDeleteMetadataOption(manager, validLibraryId, validOptionId);
        if (!deleted) throw new AdminMembersDirectoryNotFoundException('Metadata option not found');
        await this.repository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId, actorRole,
          operation: ADMIN_MEMBERS_DIRECTORY_EVENTS.METADATA_OPTION_DELETED,
          resourceType: 'admin_member_metadata_option', resourceId: deleted.id, requestId,
          oldValue: { kind: deleted.kind, value: deleted.value }, newValue: { deleted: true },
        });
        return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.METADATA_OPTION_DELETED, data: { deleted: true, id: deleted.id }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists renewal reminders scoped by libraryId and optional branchId (cap 500, newest first). */
  async listRenewalReminders(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminMemberRenewalReminderItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.listRenewalReminders(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.RENEWAL_REMINDERS_LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Records a renewal reminder for an existing member and emits an audit log entry. */
  async recordRenewalReminder(
    libraryId: string | undefined,
    memberId: string,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminMemberActorContext,
  ): Promise<ApiSuccess<AdminMemberRenewalReminderItem>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const normalizedInput = rawInput === undefined || rawInput === null ? {} : rawInput;
    const dto = this.validateDto(AdminMemberRenewalReminderCreateDto, normalizedInput);
    const channel: MemberReminderChannel = dto.channel ?? 'WHATSAPP';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const member = await this.repository.findActiveMemberScope(manager, validLibraryId, validMemberId, validBranchId);
        if (!member) throw new AdminMembersDirectoryNotFoundException('Member not found');
        const created = await this.repository.createRenewalReminder(manager, {
          libraryId: validLibraryId, branchId: member.branchId, memberId: member.id, remindedBy: actorId, channel,
        });
        if (!created) throw new AdminMembersDirectoryTransactionFailedException();
        await this.repository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId, actorRole,
          operation: ADMIN_MEMBERS_DIRECTORY_EVENTS.RENEWAL_REMINDER_RECORDED,
          resourceType: 'admin_member_renewal_reminder', resourceId: created.id, requestId,
          oldValue: null, newValue: { memberId: created.memberId, branchId: created.branchId, channel: created.channel },
        });
        return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.RENEWAL_REMINDER_RECORDED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
