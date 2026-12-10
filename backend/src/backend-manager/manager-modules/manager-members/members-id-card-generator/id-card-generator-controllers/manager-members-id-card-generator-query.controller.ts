// RESPONSIBILITY: Query & Command controllers for manager member ID cards (Rule 48).
// FLOW: HTTP request -> ManagerMembersIdCardGeneratorQueryController -> ManagerMembersIdCardGeneratorService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerMembersIdCardGeneratorListToRag } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-mappers/manager-members-id-card-generator-rag.mapper.js';
import { MANAGER_ID_CARD_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import {
  GenerateManagerIdCardDto,
  ManagerIdCardListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-dto/manager-members-id-card-generator.dto.js';
import { ManagerMembersIdCardGeneratorService } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';

@ApiTags('Manager Members - ID Card Generator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/id-cards')
export class ManagerMembersIdCardGeneratorQueryController {
  constructor(private readonly service: ManagerMembersIdCardGeneratorService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List issued member ID cards with QR payload and print counts' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listIdCards(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerIdCardListQueryDto,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain[]>> {
    return this.service.listIdCards(libraryId, query);
  }
}
