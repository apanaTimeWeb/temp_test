// RESPONSIBILITY: Service orchestrating monthly attendance history summaries.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { ManagerStudentMonthlyAttendanceDomain } from '../monthly-history-domain/manager-attendance-monthly-history.domain.ts';
import type { ManagerAttendanceMonthlyHistoryQueryDto } from '../monthly-history-dto/manager-attendance-monthly-history.dto.ts';
import {
  ManagerAttendanceMonthlyHistoryDatabaseUnavailableException,
  ManagerAttendanceMonthlyHistoryTransactionFailedException,
  ManagerAttendanceMonthlyHistoryValidationException,
} from '../monthly-history-exceptions/manager-attendance-monthly-history.exceptions.ts';
import { ManagerAttendanceMonthlyHistoryRepository } from '../monthly-history-repositories/manager-attendance-monthly-history.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    gymId: string | undefined,
    query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerStudentMonthlyAttendanceDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getMonthlySummaries(ds.manager, validGymId, query);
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
}
