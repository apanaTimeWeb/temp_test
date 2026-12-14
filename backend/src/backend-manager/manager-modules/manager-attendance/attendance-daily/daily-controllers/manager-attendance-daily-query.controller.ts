// RESPONSIBILITY: Query & Command controllers for manager daily attendance (Rule 48).
// FLOW: HTTP request -> ManagerAttendanceDailyQueryController -> ManagerAttendanceDailyService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAttendanceDailyListToRag } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily-rag.mapper.js';
import { MANAGER_ATTENDANCE_DAILY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import { ManagerAttendanceDailyQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';
import { ManagerAttendanceDailyService } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-services/manager-attendance-daily.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';

@ApiTags('Manager Attendance - Daily')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/attendance/daily')
export class ManagerAttendanceDailyQueryController {
  constructor(private readonly service: ManagerAttendanceDailyService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List daily member attendance records' })
  async listDailyAttendance(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAttendanceDailyQueryDto,
  ): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]> | unknown> {
    const res = await this.service.listDailyAttendance(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerAttendanceDailyListToRag(res.data);
    }
    return res;
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ATTENDANCE_DAILY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export daily attendance register as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAttendanceDailyQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
