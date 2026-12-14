// RESPONSIBILITY: Query controller for manager monthly attendance history (Rule 48).
// FLOW: HTTP request -> ManagerAttendanceMonthlyHistoryQueryController -> ManagerAttendanceMonthlyHistoryService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAttendanceMonthlyHistoryListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history-rag.mapper.js';
import { MANAGER_MONTHLY_HISTORY_RATE_TIER } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';
import { ManagerAttendanceMonthlyHistoryQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-dto/manager-attendance-monthly-history.dto.js';
import { ManagerAttendanceMonthlyHistoryService } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-services/manager-attendance-monthly-history.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerStudentMonthlyAttendanceDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';

@ApiTags('Manager Attendance - Monthly History')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/monthly-history')
export class ManagerAttendanceMonthlyHistoryQueryController {
  constructor(private readonly service: ManagerAttendanceMonthlyHistoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MONTHLY_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'Get monthly attendance summary and daily calendar logs for members' })
  async getMonthlySummaries(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerStudentMonthlyAttendanceDomain[]> | unknown> {
    const res = await this.service.getMonthlySummaries(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerAttendanceMonthlyHistoryListToRag(res.data);
    }
    return res;
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MONTHLY_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'Export monthly attendance summary as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAttendanceMonthlyHistoryQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
