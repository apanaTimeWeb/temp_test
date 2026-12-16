// RESPONSIBILITY: Service orchestrating manager absentee report reads and parent notifications.
// FLOW: ManagerAttendanceAbsenteeReportCommandController | ManagerAttendanceAbsenteeReportQueryController -> ManagerAttendanceAbsenteeReportService -> DataSource | ManagerAttendanceAbsenteeReportRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAttendanceAbsenteeReportDatabaseUnavailableException,
  ManagerAttendanceAbsenteeReportTransactionFailedException,
  ManagerAttendanceAbsenteeReportValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-exceptions/manager-attendance-absentee-report.exceptions.js';
import { ManagerAttendanceAbsenteeReportRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type {
  ManagerAbsenteeReportQueryDto,
  SetAbsenteeExcusedLeaveDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-attendance-absentee-report.service implementation.
 */
@Injectable()
export class ManagerAttendanceAbsenteeReportService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceAbsenteeReportRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAttendanceAbsenteeReportValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAttendanceAbsenteeReportDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listAbsentees(
    libraryId: string | undefined,
    query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listAbsentees(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.ABSENTEE_REPORT_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceAbsenteeReportTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listAbsentees(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Shift', 'Days Absent', 'Last Seen', 'Parent Phone', 'Parent Notified'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.name),
          escape(r.shift),
          String(r.daysAbsent),
          escape(r.lastSeen),
          escape(r.parentPhone ?? ''),
          String(r.parentNotified),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.ABSENTEE_REPORT_EXPORTED',
        data: {
          filename: `manager-absentee-report-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceAbsenteeReportTransactionFailedException();
    }
  }

  async sendAlerts(
    libraryId: string | undefined,
    query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<{ notifiedCount: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const notifiedCount = await ds.transaction(async (em) => {
        const list = await this.repository.listAbsentees(em, validLibraryId, query);
        let count = 0;
        for (const item of list) {
          if (!item.parentNotified) {
            await this.repository.notifyParent(em, validLibraryId, item.memberId);
            count++;
          }
        }
        return count;
      });
      return {
        success: true,
        message: 'MANAGER.ABSENTEE_ALERTS_SENT',
        data: { notifiedCount },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceAbsenteeReportTransactionFailedException();
    }
  }

  async notifyParent(
    libraryId: string | undefined,
    memberId: string,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.notifyParent(em, validLibraryId, validMemberId));
      return {
        success: true,
        message: 'MANAGER.ABSENTEE_PARENT_NOTIFIED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceAbsenteeReportTransactionFailedException();
    }
  }

  async setExcusedLeave(
    libraryId: string | undefined,
    memberId: string,
    dto: SetAbsenteeExcusedLeaveDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) =>
        this.repository.setExcusedLeave(em, validLibraryId, validMemberId, dto),
      );
      return {
        success: true,
        message: 'MANAGER.ABSENTEE_EXCUSED_LEAVE_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAttendanceAbsenteeReportTransactionFailedException();
    }
  }
}
