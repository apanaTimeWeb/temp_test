// RESPONSIBILITY: Command controller for manager seat gap report status mutations (Rule 48).
// FLOW: HTTP request -> ManagerAccountingSeatGapReportCommandController -> ManagerAccountingSeatGapReportService -> response envelope

import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  SetMetadata,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_SEAT_GAP_WRITE_TIER } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { UpdateManagerSeatGapStatusDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-dto/manager-accounting-seat-gap-report.dto.js';
import { ManagerAccountingSeatGapReportService } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Manager Accounting - Seat Gap Report')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/seat-gap-report')
export class ManagerAccountingSeatGapReportCommandController {
  constructor(private readonly service: ManagerAccountingSeatGapReportService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEAT_GAP_WRITE_TIER)
  @ApiOperation({ summary: 'Toggle maintenance vs vacant status for a seat gap entry' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateManagerSeatGapStatusDto,
  ): Promise<ApiSuccess<{ id: string; status: 'vacant' | 'maintenance' }>> {
    return this.service.updateStatus(libraryId, id, dto.status);
  }
}
