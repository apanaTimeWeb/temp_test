// RESPONSIBILITY: Query controller for manager seat allocation history (Rule 48).
// FLOW: HTTP request -> ManagerSeatsHistoryQueryController -> ManagerSeatsHistoryService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSeatsHistoryListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-mappers/manager-seats-history-rag.mapper.js';
import { MANAGER_SEATS_HISTORY_RATE_TIER } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';
import { ManagerSeatsHistoryQueryDto } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-dto/manager-seats-history.dto.js';
import { ManagerSeatsHistoryService } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-services/manager-seats-history.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';

@ApiTags('Manager Seats - History')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/seats/history')
export class ManagerSeatsHistoryQueryController {
  constructor(private readonly service: ManagerSeatsHistoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'List historical seat allocation, transfer, and release records' })
  async listHistory(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerSeatsHistoryRowDomain[]>> {
    const result = await this.service.listHistory(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerSeatsHistoryListToRag(result) as ApiSuccess<ManagerSeatsHistoryRowDomain[]>;
    }
    return result;
  }
}
