// RESPONSIBILITY: Service orchestrating tenant/branch-scoped QR attendance scans, recent logs, and redacted audit logging.
// FLOW: ManagerAttendanceQrScannerControllers -> Service -> Repository -> PostgreSQL

import { randomUUID, timingSafeEqual } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import { MANAGER_QR_SCANNER_MESSAGES } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import {
  ManagerAttendanceQrScannerConflictException,
  ManagerAttendanceQrScannerDatabaseUnavailableException,
  ManagerAttendanceQrScannerForbiddenException,
  ManagerAttendanceQrScannerTransactionFailedException,
  ManagerAttendanceQrScannerValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import { recordQrScanAudit } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner-audit.helper.js';
import { ManagerAttendanceQrScannerRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';
import type { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import type { ManagerQrScannerActorContext } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRIVILEGED_SCAN_ROLES = new Set(['MANAGER', 'BRANCH_MANAGER', 'ADMIN', 'LIBRARY_OWNER', 'OWNER', 'SUPERADMIN']);

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

/**
 * Orchestrates tenant/branch-scoped QR check-in/check-out transactions and recent scan pagination.
 */
@Injectable()
export class ManagerAttendanceQrScannerService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceQrScannerRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerAttendanceQrScannerValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerAttendanceQrScannerDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerQrScannerActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAttendanceQrScannerForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '23505') throw new ManagerAttendanceQrScannerConflictException('Duplicate QR attendance scan conflict.');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerAttendanceQrScannerValidationException('Invalid input or reference format.');
    }
    throw new ManagerAttendanceQrScannerTransactionFailedException();
  }

  /**
   * Lists paginated recent QR scans for today's tenant business date scoped to verified JWT libraryId and branch scope.
   */
  async listRecentScans(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
    actor?: ManagerQrScannerActorContext,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const clock = await this.repository.resolveTenantBusinessClock(ds.manager, validLibraryId);
      const result = await this.repository.listRecentScans(ds.manager, validLibraryId, clock.businessDate, validBranchId, pagination);
      return {
        success: true,
        message: MANAGER_QR_SCANNER_MESSAGES.LISTED,
        data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically processes a QR check-in or check-out inside tenant/branch scope with redacted audit log.
   */
  async processScan(
    libraryId: string | undefined,
    dto: ScanManagerQrAttendanceDto,
    actor?: ManagerQrScannerActorContext,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validBranchId = this.resolveBranchId(dto.branchId, actor);
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const isPrivileged = PRIVILEGED_SCAN_ROLES.has(actorRole) || Boolean(actor?.roles?.some((r) => PRIVILEGED_SCAN_ROLES.has(r.trim().toUpperCase())));
    if (dto.overrideEarly && !isPrivileged) {
      throw new ManagerAttendanceQrScannerForbiddenException('Early-shift override requires authorized manager/admin role.');
    }
    const configuredOverridePin = process.env.QR_OVERRIDE_PIN?.trim() ?? '';
    if (dto.overrideEarly) {
      if (configuredOverridePin.length === 0) {
        throw new ManagerAttendanceQrScannerForbiddenException('Kiosk override PIN is not configured; early-shift override is disabled.');
      }
      const providedPin = dto.overridePin?.trim() ?? '';
      const expectedBuf = Buffer.from(configuredOverridePin, 'utf8');
      const providedBuf = Buffer.from(providedPin, 'utf8');
      if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
        throw new ManagerAttendanceQrScannerForbiddenException('Valid kiosk override PIN is required to bypass early-shift restriction.');
      }
    }
    const isSignedQr = Boolean(dto.smartId?.trim().startsWith('idc1.'));
    if (!isSignedQr && !isPrivileged) {
      throw new ManagerAttendanceQrScannerForbiddenException('Signed idc1 QR token is required for non-manager check-in.');
    }
    const scanMethod = isSignedQr ? 'SIGNED_QR' : dto.memberId ? 'UUID' : 'MANUAL_CODE';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const clock = await this.repository.resolveTenantBusinessClock(em, validLibraryId);
        const outcome = await this.repository.processScan(em, validLibraryId, dto, clock, validBranchId);
        await recordQrScanAudit(em, {
          libraryId: validLibraryId,
          actorId: validActorId,
          actorRole,
          requestId,
          operation: outcome.result.action === 'CHECK_OUT' ? 'QR_CHECK_OUT' : 'QR_CHECK_IN',
          resourceId: outcome.result.id,
          newValue: {
            memberId: outcome.result.memberId,
            branchId: outcome.branchId,
            action: outcome.result.action,
            scanMethod,
            overrideApplied: Boolean(outcome.result.overrideApplied),
          },
          detail: `QR ${outcome.result.action} (${scanMethod}) recorded for ${outcome.result.smartId}`,
        });
        return outcome.result;
      });
      return {
        success: true,
        message: data.action === 'CHECK_OUT' ? MANAGER_QR_SCANNER_MESSAGES.CHECKED_OUT : MANAGER_QR_SCANNER_MESSAGES.CHECKED_IN,
        data,
        requestId,
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }
}
