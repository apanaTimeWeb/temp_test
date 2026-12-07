// RESPONSIBILITY: Service orchestrating QR attendance check-in/check-out and recent scan logs.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { ManagerQrScanResultDomain } from '../qr-scanner-domain/manager-attendance-qr-scanner.domain.ts';
import type { ScanManagerQrAttendanceDto } from '../qr-scanner-dto/manager-attendance-qr-scanner.dto.ts';
import {
  ManagerAttendanceQrScannerDatabaseUnavailableException,
  ManagerAttendanceQrScannerTransactionFailedException,
  ManagerAttendanceQrScannerValidationException,
} from '../qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.ts';
import { ManagerAttendanceQrScannerRepository } from '../qr-scanner-repositories/manager-attendance-qr-scanner.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

  async listRecentScans(gymId?: string, branchId?: string): Promise<ApiSuccess<ManagerQrScanResultDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listRecentScans(ds.manager, validGymId, validBranchId);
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
    gymId: string | undefined,
    dto: ScanManagerQrAttendanceDto,
  ): Promise<ApiSuccess<ManagerQrScanResultDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.processScan(em, validGymId, dto));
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
