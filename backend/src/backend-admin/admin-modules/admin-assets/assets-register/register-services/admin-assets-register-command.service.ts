// RESPONSIBILITY: Transactional command service for assets register mutations with audit_logs and outbox_events.
// FLOW: AdminAssetsRegisterService -> AdminAssetsRegisterCommandService -> DataSource | AdminAssetsRegisterRepository

import { randomUUID } from 'node:crypto';

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ADMIN_ASSETS_REGISTER_EVENTS,
  ADMIN_ASSETS_REGISTER_MESSAGES,
  ADMIN_ASSETS_REGISTER_UUID_RE,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import {
  validateAssetDatesAndMoney,
  validateAssetDto,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register-validation.domain.js';
import { AdminAssetsRegisterCreateDto } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register.dto.js';
import { AdminAssetsRegisterUpdateAmcDto } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register-extra.dto.js';
import { AdminAssetsRegisterUpdateDto } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register-update.dto.js';
import {
  AdminAssetsRegisterConflictException,
  AdminAssetsRegisterNotFoundException,
  AdminAssetsRegisterUnauthorizedException,
  AdminAssetsRegisterValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import {
  AdminAssetAmcStatus,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register-asset.entity.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAssetDomain } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

export interface AdminAssetActorMeta {
  readonly actorId?: string;
  readonly actorRole?: string;
}

export interface AssetServiceGuards {
  readonly assertUuid: (val: string | undefined, field: string) => string;
  readonly assertDb: () => DataSource;
  readonly handleDbError: (err: unknown, conflictMsg: string) => never;
}

/** Handles atomic create/update/AMC/delete operations for admin_assets. */
@Injectable()
export class AdminAssetsRegisterCommandService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAssetsRegisterRepository,
  ) {}

  private assertActor(actor?: AdminAssetActorMeta): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_ASSETS_REGISTER_UUID_RE.test(actorId)) {
      throw new AdminAssetsRegisterUnauthorizedException('Authenticated actor identity is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private runInTx<T>(ds: DataSource, work: (manager: EntityManager) => Promise<T>): Promise<T> {
    return typeof ds.transaction === 'function' ? ds.transaction(work) : work(ds.manager);
  }

  async createAsset(
    guards: AssetServiceGuards,
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminAssetActorMeta,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = guards.assertUuid(libraryId, 'libraryId');
    const trustedActor = this.assertActor(actor);
    const dto = validateAssetDto(AdminAssetsRegisterCreateDto, rawInput);
    validateAssetDatesAndMoney(dto);
    const assetCode = dto.assetCode.trim();
    const name = dto.name.trim();
    if (!assetCode || !name) {
      throw new AdminAssetsRegisterValidationException('assetCode and name cannot be blank', [
        { field: !assetCode ? 'assetCode' : 'name', message: 'Cannot be blank' },
      ]);
    }
    const ds = guards.assertDb();
    const requestId = randomUUID();
    try {
      const created = await this.runInTx(ds, async (manager) => {
        if (!(await this.repository.branchBelongsToLibrary(manager, validLibraryId, dto.branchId.toLowerCase()))) {
          throw new AdminAssetsRegisterNotFoundException('Referenced branch does not exist for this library');
        }
        if (await this.repository.assetCodeExists(manager, validLibraryId, assetCode)) {
          throw new AdminAssetsRegisterConflictException('Asset code already exists for this library');
        }
        const purchaseDate = dto.purchaseDate ?? (await this.repository.getTenantToday(manager, validLibraryId));
        const row = await this.repository.createAsset(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          assetCode,
          name,
          category: dto.category,
          locationWithinBranch: dto.locationWithinBranch?.trim() || 'Main Floor',
          purchaseDate,
          purchaseCostMinor: dto.purchaseCostMinor,
          currentBookValueMinor: dto.currentBookValueMinor ?? dto.purchaseCostMinor,
          currency: dto.currency ?? 'INR',
          vendorName: dto.vendorName?.trim() || 'Direct',
          vendorContact: dto.vendorContact?.trim() || null,
          warrantyExpiryDate: dto.warrantyExpiryDate ?? null,
          amcStatus: dto.amcStatus ?? AdminAssetAmcStatus.NOT_APPLICABLE,
          amcVendorName: dto.amcVendorName?.trim() || null,
          amcVendorContact: dto.amcVendorContact?.trim() || null,
          amcExpiryDate: dto.amcExpiryDate ?? null,
          lastServiceDate: dto.lastServiceDate ?? null,
          nextScheduledServiceDate: dto.nextScheduledServiceDate ?? null,
          status: dto.status ?? AdminAssetStatus.OPERATIONAL,
          serialNumber: dto.serialNumber?.trim() || null,
          notes: dto.notes?.trim() || null,
        });
        await this.writeAuditAndOutbox(
          manager, validLibraryId, trustedActor, ADMIN_ASSETS_REGISTER_EVENTS.CREATED, row.id, requestId, null,
          { assetCode: row.assetCode, name: row.name, category: row.category, status: row.status, amcStatus: row.amcStatus },
          { libraryId: validLibraryId, branchId: row.branchId, assetId: row.id, assetCode: row.assetCode, actorId: trustedActor.actorId },
        );
        return row;
      });
      return { success: true, message: ADMIN_ASSETS_REGISTER_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      guards.handleDbError(err, 'Asset code already exists for this library');
    }
  }

  async updateAsset(
    guards: AssetServiceGuards,
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminAssetActorMeta,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = guards.assertUuid(libraryId, 'libraryId');
    const validId = guards.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? guards.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const dto = validateAssetDto(AdminAssetsRegisterUpdateDto, rawInput);
    validateAssetDatesAndMoney(dto);
    if (dto.name !== undefined && dto.name.trim().length === 0) {
      throw new AdminAssetsRegisterValidationException('name cannot be blank', [{ field: 'name', message: 'name cannot be blank' }]);
    }
    if (dto.vendorName !== undefined && dto.vendorName.trim().length === 0) {
      throw new AdminAssetsRegisterValidationException('vendorName cannot be blank', [{ field: 'vendorName', message: 'vendorName cannot be blank' }]);
    }
    const patch = {
      name: dto.name?.trim(), category: dto.category, locationWithinBranch: dto.locationWithinBranch?.trim(),
      purchaseCostMinor: dto.purchaseCostMinor, currentBookValueMinor: dto.currentBookValueMinor,
      vendorName: dto.vendorName?.trim(), vendorContact: dto.vendorContact === undefined ? undefined : (dto.vendorContact.trim() || null),
      warrantyExpiryDate: dto.warrantyExpiryDate, status: dto.status, lastServiceDate: dto.lastServiceDate,
      nextScheduledServiceDate: dto.nextScheduledServiceDate,
      serialNumber: dto.serialNumber === undefined ? undefined : (dto.serialNumber.trim() || null),
      notes: dto.notes === undefined ? undefined : (dto.notes.trim() || null),
    };
    if (Object.values(patch).every((v) => v === undefined)) {
      throw new AdminAssetsRegisterValidationException('At least one updatable field is required', [{ field: 'body', message: 'No fields to update' }]);
    }
    const ds = guards.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!before) throw new AdminAssetsRegisterNotFoundException();
        if (
          dto.warrantyExpiryDate !== undefined ||
          dto.purchaseCostMinor !== undefined ||
          dto.currentBookValueMinor !== undefined ||
          dto.lastServiceDate !== undefined ||
          dto.nextScheduledServiceDate !== undefined
        ) {
          validateAssetDatesAndMoney({
            purchaseDate: dto.warrantyExpiryDate !== undefined ? (before.purchaseDate ?? undefined) : undefined,
            warrantyExpiryDate: dto.warrantyExpiryDate,
            lastServiceDate: dto.lastServiceDate ?? (before.lastServiceDate ?? undefined),
            nextScheduledServiceDate: dto.nextScheduledServiceDate ?? (before.nextScheduledServiceDate ?? undefined),
            purchaseCostMinor: dto.purchaseCostMinor ?? before.purchaseCostMinor,
            currentBookValueMinor: dto.currentBookValueMinor ?? before.currentBookValueMinor,
          });
        }
        const row = await this.repository.updateAsset(manager, validLibraryId, validId, patch, validBranchId);
        if (!row) throw new AdminAssetsRegisterNotFoundException();
        await this.writeAuditAndOutbox(
          manager, validLibraryId, trustedActor, ADMIN_ASSETS_REGISTER_EVENTS.UPDATED, row.id, requestId,
          { name: before.name, status: before.status, purchaseCostMinor: before.purchaseCostMinor, currentBookValueMinor: before.currentBookValueMinor, vendorName: before.vendorName, warrantyExpiryDate: before.warrantyExpiryDate },
          { name: row.name, status: row.status, purchaseCostMinor: row.purchaseCostMinor, currentBookValueMinor: row.currentBookValueMinor, vendorName: row.vendorName, warrantyExpiryDate: row.warrantyExpiryDate },
          { libraryId: validLibraryId, branchId: row.branchId, assetId: row.id, status: row.status, actorId: trustedActor.actorId },
        );
        return row;
      });
      return { success: true, message: ADMIN_ASSETS_REGISTER_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      guards.handleDbError(err, 'Asset update conflict');
    }
  }

  async updateAmc(
    guards: AssetServiceGuards,
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminAssetActorMeta,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    const validLibraryId = guards.assertUuid(libraryId, 'libraryId');
    const validId = guards.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? guards.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const dto = validateAssetDto(AdminAssetsRegisterUpdateAmcDto, rawInput);
    validateAssetDatesAndMoney(dto);
    const ds = guards.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!before) throw new AdminAssetsRegisterNotFoundException();
        validateAssetDatesAndMoney({
          lastServiceDate: dto.lastServiceDate ?? (before.lastServiceDate ?? undefined),
          nextScheduledServiceDate: dto.nextScheduledServiceDate ?? (before.nextScheduledServiceDate ?? undefined),
        });
        const row = await this.repository.updateAmc(manager, validLibraryId, validId, {
          amcStatus: dto.amcStatus,
          amcVendorName: dto.amcVendorName === undefined ? undefined : (dto.amcVendorName.trim() || null),
          amcVendorContact: dto.amcVendorContact === undefined ? undefined : (dto.amcVendorContact.trim() || null),
          amcExpiryDate: dto.amcExpiryDate,
          lastServiceDate: dto.lastServiceDate,
          nextScheduledServiceDate: dto.nextScheduledServiceDate,
          notes: dto.notes === undefined ? undefined : (dto.notes.trim() || null),
        }, validBranchId);
        if (!row) throw new AdminAssetsRegisterNotFoundException();
        await this.writeAuditAndOutbox(
          manager, validLibraryId, trustedActor, ADMIN_ASSETS_REGISTER_EVENTS.AMC_UPDATED, row.id, requestId,
          { amcStatus: before.amcStatus, amcExpiryDate: before.amcExpiryDate },
          { amcStatus: row.amcStatus, amcExpiryDate: row.amcExpiryDate },
          { libraryId: validLibraryId, branchId: row.branchId, assetId: row.id, amcStatus: row.amcStatus, actorId: trustedActor.actorId },
        );
        return row;
      });
      return { success: true, message: ADMIN_ASSETS_REGISTER_MESSAGES.AMC_UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      guards.handleDbError(err, 'AMC update conflict');
    }
  }

  async deleteAsset(
    guards: AssetServiceGuards,
    libraryId: string | undefined,
    id: string,
    branchId?: string,
    actor?: AdminAssetActorMeta,
  ): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = guards.assertUuid(libraryId, 'libraryId');
    const validId = guards.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? guards.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const ds = guards.assertDb();
    const requestId = randomUUID();
    try {
      const deleted = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!before) throw new AdminAssetsRegisterNotFoundException();
        const res = await this.repository.softDeleteAsset(manager, validLibraryId, validId, validBranchId);
        if (!res) throw new AdminAssetsRegisterNotFoundException();
        await this.writeAuditAndOutbox(
          manager, validLibraryId, trustedActor, ADMIN_ASSETS_REGISTER_EVENTS.DELETED, res.id, requestId,
          { assetCode: before.assetCode, status: before.status },
          { deleted: true },
          { libraryId: validLibraryId, branchId: before.branchId, assetId: res.id, actorId: trustedActor.actorId },
        );
        return res;
      });
      return { success: true, message: ADMIN_ASSETS_REGISTER_MESSAGES.DELETED, data: deleted, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      guards.handleDbError(err, 'Asset delete conflict');
    }
  }

  private async writeAuditAndOutbox(
    manager: EntityManager, libraryId: string, actor: { actorId: string; actorRole: string },
    operation: string, resourceId: string, requestId: string,
    oldValue: Record<string, unknown> | null, newValue: Record<string, unknown> | null, outboxPayload: Record<string, unknown>,
  ): Promise<void> {
    await this.repository.insertAuditLog(manager, { libraryId, actorId: actor.actorId, actorRole: actor.actorRole, operation, resourceId, requestId, oldValue, newValue });
    await this.repository.insertOutboxEvent(manager, { eventType: operation, aggregateId: resourceId, payload: outboxPayload });
  }
}
