// RESPONSIBILITY: Thin command controller for re-queueing WhatsApp delivery logs with verified actor context and idempotency (Rule 48, 103).
// FLOW: HTTP POST -> ManagerCommunicationWhatsappLogsCommandController -> ManagerCommunicationWhatsappLogsService -> ApiResponse envelope

import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  SetMetadata,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_WHATSAPP_LOGS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { ManagerCommunicationWhatsappLogsService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-services/manager-communication-whatsapp-logs.service.js';

import {
  BulkQueueManagerWhatsappDto,
  CreateManualWhatsappLogDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type { ManagerWhatsappLogsActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerWhatsappLogsActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Communication - WhatsApp Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:communication-whatsapp-logs')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/whatsapp-logs')
export class ManagerCommunicationWhatsappLogsCommandController {
  constructor(private readonly service: ManagerCommunicationWhatsappLogsService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Record a manual client-side WhatsApp Web dispatch log' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Recorded manual WhatsApp log envelope' })
  logManualMessage(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManualWhatsappLogDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain>> {
    return this.service.logManualMessage(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/resend')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Re-queue a FAILED WhatsApp message' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Re-queued WhatsApp log envelope' })
  resendMessage(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain>> {
    return this.service.resendMessage(libraryId, id, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe bulk retries' })
  @Post('bulk-queue')
  @HttpCode(HttpStatus.ACCEPTED)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Queue bulk WhatsApp messages for provider dispatch (max 100 per call)' })
  @ApiResponse({ status: HttpStatus.ACCEPTED, description: 'Queued batch summary and honest provider status' })
  bulkQueueMessages(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: BulkQueueManagerWhatsappDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ queuedIds: string[]; queuedCount: number; skippedCount: number; providerStatus: 'CONFIGURED' | 'PROVIDER_NOT_CONFIGURED' }>> {
    return this.service.bulkQueueMessages(libraryId, dto, extractVerifiedActor(req));
  }
}
