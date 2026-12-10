// RESPONSIBILITY: Service orchestrating monthly attendance history summaries.
// FLOW: ManagerAttendanceMonthlyHistoryQueryController -> ManagerAttendanceMonthlyHistoryService -> DataSource | ManagerAttendanceMonthlyHistoryRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAttendanceMonthlyHistoryDatabaseUnavailableException,
  ManagerAttendanceMonthlyHistoryTransactionFailedException,
  ManagerAttendanceMonthlyHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-exceptions/manager-attendance-monthly-history.exceptions.js';
import { ManagerAttendanceMonthlyHistoryRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-repositories/manager-attendance-monthly-history.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerStudentMonthlyAttendanceDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';
import type { ManagerAttendanceMonthlyHistoryQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-dto/manager-attendance-monthly-history.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-attendance-monthly-history.service implementation.
 */
@Injectable()
export class ManagerAttendanceMonthlyHistoryService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceMonthlyHistoryRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAttendanceMonthlyHistoryValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAttendanceMonthlyHistoryDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getMonthlySummaries(
    libraryId: string | undefined,
    query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerStudentMonthlyAttendanceDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getMonthlySummaries(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.MONTHLY_ATTENDANCE_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceMonthlyHistoryTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.getMonthlySummaries(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Shift', 'Seat', 'Month', 'Present', 'Absent', 'Late', 'Rate %', 'Study Hours'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          escape(r.shift),
          escape(r.seat),
          escape(r.month),
          String(r.presentDays),
          String(r.absentDays),
          String(r.lateDays),
          `${r.attendanceRate}%`,
          String(r.totalStudyHours),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.MONTHLY_ATTENDANCE_EXPORTED',
        data: {
          filename: `manager-monthly-attendance-${query.month ?? new Date().toISOString().slice(0, 7)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceMonthlyHistoryTransactionFailedException();
    }
  }
}
