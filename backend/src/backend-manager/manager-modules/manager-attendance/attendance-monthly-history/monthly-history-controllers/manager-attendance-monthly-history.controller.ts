// RESPONSIBILITY: Query controller for manager monthly attendance history (Rule 48).
import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_MONTHLY_HISTORY_RATE_TIER } from '../monthly-history-constants/manager-attendance-monthly-history.constants.ts';
import type { ManagerStudentMonthlyAttendanceDomain } from '../monthly-history-domain/manager-attendance-monthly-history.domain.ts';
import { ManagerAttendanceMonthlyHistoryQueryDto } from '../monthly-history-dto/manager-attendance-monthly-history.dto.ts';
import { ManagerAttendanceMonthlyHistoryService } from '../monthly-history-services/manager-attendance-monthly-history.service.ts';

@ApiTags('Manager Attendance - Monthly History')
@Controller('api/v1/manager/attendance/monthly-history')
export class ManagerAttendanceMonthlyHistoryQueryController {
  constructor(private readonly service: ManagerAttendanceMonthlyHistoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MONTHLY_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'Get monthly attendance summary and daily calendar logs for members' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getMonthlySummaries(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerStudentMonthlyAttendanceDomain[]>> {
    return this.service.getMonthlySummaries(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MONTHLY_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'Export monthly attendance summary as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}
