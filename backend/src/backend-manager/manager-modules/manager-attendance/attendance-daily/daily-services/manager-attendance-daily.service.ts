// RESPONSIBILITY: Service orchestrating daily attendance reads, CSV export, mark, and bulk-mark.
// FLOW: ManagerAttendanceDailyCommandController | ManagerAttendanceDailyQueryController -> ManagerAttendanceDailyService -> DataSource | ManagerAttendanceDailyRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAttendanceDailyDatabaseUnavailableException,
  ManagerAttendanceDailyTransactionFailedException,
  ManagerAttendanceDailyValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';
import { ManagerAttendanceDailyRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import type {
  BulkMarkManagerDailyAttendanceDto,
  ManagerAttendanceDailyQueryDto,
  MarkManagerDailyAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-attendance-daily.service implementation.
 */
@Injectable()
export class ManagerAttendanceDailyService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceDailyRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAttendanceDailyValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAttendanceDailyDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listDailyAttendance(
    libraryId: string | undefined,
    query: ManagerAttendanceDailyQueryDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listDailyAttendance(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.ATTENDANCE_DAILY_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceDailyTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAttendanceDailyQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listDailyAttendance(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Shift', 'Seat', 'Date', 'Status', 'In Time', 'Out Time'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          escape(r.shift),
          escape(r.seat),
          escape(r.attendanceDate),
          escape(r.status),
          escape(r.inTime ?? ''),
          escape(r.outTime ?? ''),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.ATTENDANCE_DAILY_EXPORTED',
        data: {
          filename: `manager-attendance-${(query.date ?? new Date().toISOString().slice(0, 10)).slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceDailyTransactionFailedException();
    }
  }

  async markAttendance(
    libraryId: string | undefined,
    dto: MarkManagerDailyAttendanceDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.markAttendance(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.ATTENDANCE_MARKED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceDailyTransactionFailedException();
    }
  }

  async bulkMarkAttendance(
    libraryId: string | undefined,
    dto: BulkMarkManagerDailyAttendanceDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction(async (em) => {
        const results: ManagerAttendanceDailyRecordDomain[] = [];
        for (const rec of dto.records) {
          results.push(await this.repository.markAttendance(em, validLibraryId, rec));
        }
        return results;
      });
      return {
        success: true,
        message: 'MANAGER.ATTENDANCE_BULK_MARKED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceDailyTransactionFailedException();
    }
  }
}
