// RESPONSIBILITY: Thin query controller for member ID cards with verified actor, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerMembersIdCardGeneratorQueryController -> ManagerMembersIdCardGeneratorService

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { MANAGER_ID_CARD_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import { ManagerIdCardListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-dto/manager-members-id-card-generator.dto.js';
import { mapManagerMembersIdCardGeneratorListToRag } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-mappers/manager-members-id-card-generator-rag.mapper.js';
import { ManagerMembersIdCardGeneratorService } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import type {
  ManagerIdCardActorContext,
  ManagerIdCardCandidateDto,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-types/manager-members-id-card-generator.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerIdCardActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Members - ID Card Generator')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-id-card-generator')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/id-cards')
export class ManagerMembersIdCardGeneratorQueryController {
  constructor(private readonly service: ManagerMembersIdCardGeneratorService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List issued member ID cards with QR payload and print counts' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated issued ID cards envelope (or PII-free RAG projection)' })
  async listIdCards(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerIdCardListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain[]> | unknown> {
    const result = await this.service.listIdCards(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerMembersIdCardGeneratorListToRag(result);
    }
    return result;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch shifts for ID card filtering' })
  listShifts(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerIdCardListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    return this.service.listBranchShifts(libraryId, query.branchId, extractVerifiedActor(req));
  }

  @Get('candidates')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch members with shift, seat, plan, and ID card print telemetry' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Candidate list envelope' })
  async listCandidates(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerIdCardListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerIdCardCandidateDto[]> | unknown> {
    const result = await this.service.listCandidates(libraryId, query.branchId, extractVerifiedActor(req), {
      page: query.page,
      limit: query.limit,
    });
    return query.format === 'rag' ? mapManagerMembersIdCardGeneratorListToRag(result) : result;
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get single member ID card profile by member UUID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Candidate profile envelope' })
  getCandidateById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerIdCardCandidateDto>> {
    return this.service.getCandidateById(libraryId, id, extractVerifiedActor(req));
  }
}
