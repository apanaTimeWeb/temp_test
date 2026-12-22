// RESPONSIBILITY: Nest CQRS command routes for branches-overview with RBAC, idempotency, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminBranchesOverviewCommandController

import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminBranchesOverviewBranchCloseService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-close.service.js';
import { SuperadminBranchesOverviewBranchCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-create.service.js';
import { SuperadminBranchesOverviewBranchStatusService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-status.service.js';
import { SuperadminBranchesOverviewBranchUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-branch-update.service.js';
import { SuperadminBranchesOverviewManagerTransferService } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-manager-transfer.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/contracts/core-contracts.stub.js';
import type { SuperadminBranchesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-dto/superadmin-branches-overview-command-response.dto.js';

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - branches-overview')
@Controller('api/v1/superadmin/branches')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminBranchesOverviewCommandController {
  constructor(
    private readonly createService: SuperadminBranchesOverviewBranchCreateService,
    private readonly closeService: SuperadminBranchesOverviewBranchCloseService,
    private readonly transferService: SuperadminBranchesOverviewManagerTransferService,
    private readonly updateService: SuperadminBranchesOverviewBranchUpdateService,
    private readonly statusService: SuperadminBranchesOverviewBranchStatusService,
  ) {}

  @ApiOperation({ summary: 'POST branches-overview (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Branch created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branch creation payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post()
  async create(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.createService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'POST branches-overview (close)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch closed safely.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Branch closure safety invariants failed.' })
  @Post('close')
  @HttpCode(HttpStatus.OK)
  async closeSafely(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.closeService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'POST branches-overview (transfer-manager)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch manager transferred.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found.' })
  @Post('transfer-manager')
  @HttpCode(HttpStatus.OK)
  async transferManager(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.transferService.execute(req.user as StandalonePlatformActorContext, idempotencyKey, body);
  }

  @ApiOperation({ summary: 'PATCH branches-overview (:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branch UUID or payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found.' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateBranch(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.updateService.execute(req.user as StandalonePlatformActorContext, id, body);
  }

  @ApiOperation({ summary: 'PATCH branches-overview (:id/status)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch status updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branch UUID or status payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch not found.' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  async updateStatus(
    @Req() req: { user?: StandalonePlatformActorContext },
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: unknown,
  ): Promise<SuperadminBranchesOverviewCommandResponseDto> {
    return this.statusService.execute(req.user as StandalonePlatformActorContext, id, body);
  }
}
