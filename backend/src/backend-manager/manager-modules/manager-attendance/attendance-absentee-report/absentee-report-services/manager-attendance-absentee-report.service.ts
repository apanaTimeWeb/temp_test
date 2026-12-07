// RESPONSIBILITY: Service orchestrating manager absentee report reads and parent notifications.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { ManagerAbsenteeReportRowDomain } from '../absentee-report-domain/manager-attendance-absentee-report.domain.ts';
import type { ManagerAbsenteeReportQueryDto } from '../absentee-report-dto/manager-attendance-absentee-report.dto.ts';
import {
  ManagerAttendanceAbsenteeReportDatabaseUnavailableException,
  ManagerAttendanceAbsenteeReportTransactionFailedException,
  ManagerAttendanceAbsenteeReportValidationException,
} from '../absentee-report-exceptions/manager-attendance-absentee-report.exceptions.ts';
import { ManagerAttendanceAbsenteeReportRepository } from '../absentee-report-repositories/manager-attendance-absentee-report.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    gymId: string | undefined,
    query: ManagerAbsenteeReportQueryDto,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listAbsentees(ds.manager, validGymId, query);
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

  async notifyParent(
    gymId: string | undefined,
    memberId: string,
  ): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.notifyParent(em, validGymId, validMemberId));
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
}
