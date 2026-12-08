// RESPONSIBILITY: Query & Command controllers for manager member ID cards (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_ID_CARD_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import {
  GenerateManagerIdCardDto,
  ManagerIdCardListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-dto/manager-members-id-card-generator.dto.js';
import { ManagerMembersIdCardGeneratorService } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator.service.js';

@ApiTags('Manager Members - ID Card Generator')
@Controller('api/v1/manager/members/id-cards')
export class ManagerMembersIdCardGeneratorQueryController {
  constructor(private readonly service: ManagerMembersIdCardGeneratorService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List issued member ID cards with QR payload and print counts' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listIdCards(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerIdCardListQueryDto,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain[]>> {
    return this.service.listIdCards(gymId, query);
  }
}

@ApiTags('Manager Members - ID Card Generator')
@Controller('api/v1/manager/members/id-cards')
export class ManagerMembersIdCardGeneratorCommandController {
  constructor(private readonly service: ManagerMembersIdCardGeneratorService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Generate a digital/printable ID card for a member' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  generateCard(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: GenerateManagerIdCardDto,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    return this.service.generateCard(gymId, dto);
  }

  @Patch(':id/print')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ID_CARD_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Increment print count for an issued ID card' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  recordPrint(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    return this.service.recordPrint(gymId, id);
  }
}
