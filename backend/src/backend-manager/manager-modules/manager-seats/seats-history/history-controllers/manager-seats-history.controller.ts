// RESPONSIBILITY: Query controller for manager seat allocation history (Rule 48).
import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_SEATS_HISTORY_RATE_TIER } from '../history-constants/manager-seats-history.constants.ts';
import type { ManagerSeatsHistoryRowDomain } from '../history-domain/manager-seats-history.domain.ts';
import { ManagerSeatsHistoryQueryDto } from '../history-dto/manager-seats-history.dto.ts';
import { ManagerSeatsHistoryService } from '../history-services/manager-seats-history.service.ts';

@ApiTags('Manager Seats - History')
@Controller('api/v1/manager/seats/history')
export class ManagerSeatsHistoryQueryController {
  constructor(private readonly service: ManagerSeatsHistoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'List historical seat allocation, transfer, and release records' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listHistory(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSeatsHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerSeatsHistoryRowDomain[]>> {
    return this.service.listHistory(gymId, query);
  }
}
