// RESPONSIBILITY: Service orchestrating QR attendance check-in/check-out and recent scan logs.
// FLOW: ManagerAttendanceQrScannerCommandController | ManagerAttendanceQrScannerQueryController -> ManagerAttendanceQrScannerService -> DataSource | ManagerAttendanceQrScannerRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAttendanceQrScannerDatabaseUnavailableException,
  ManagerAttendanceQrScannerTransactionFailedException,
  ManagerAttendanceQrScannerValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import { ManagerAttendanceQrScannerRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';
import type { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-attendance-qr-scanner.service implementation.
 */
@Injectable()
export class ManagerAttendanceQrScannerService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceQrScannerRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAttendanceQrScannerValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAttendanceQrScannerDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listRecentScans operation.
   * @returns Promise resolving to the operation result.
   */
  async listRecentScans(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ApiSuccess<ManagerQrScanResultDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listRecentScans(ds.manager, validLibraryId, validBranchId, pagination);
      return {
        success: true,
        message: 'MANAGER.QR_SCANS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceQrScannerTransactionFailedException();
    }
  }

  async processScan(
    libraryId: string | undefined,
    dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.processScan(em, validLibraryId, dto));
      return {
        success: true,
        message: data.action === 'CHECK_OUT' ? 'MANAGER.QR_CHECKED_OUT' : 'MANAGER.QR_CHECKED_IN',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceQrScannerTransactionFailedException();
    }
  }
}
