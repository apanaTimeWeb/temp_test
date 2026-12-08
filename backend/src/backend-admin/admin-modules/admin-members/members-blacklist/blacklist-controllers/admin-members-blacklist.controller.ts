// RESPONSIBILITY: Query & command controllers for member blacklist (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminMembersBlacklistListToRag } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_BLACKLIST_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';
import { AdminMembersBlacklistCreateDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-dto/admin-members-blacklist.dto.js';
import { AdminMembersBlacklistService } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-services/admin-members-blacklist.service.js';

@ApiTags('Admin Members - Blacklist')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members/blacklist')
export class AdminMembersBlacklistQueryController {
  constructor(private readonly service: AdminMembersBlacklistService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_BLACKLIST_RATE_TIER)
  @ApiOperation({ summary: 'List blacklisted members for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listEntries(@AdminTenantId() gymId?: string): Promise<ApiSuccess<AdminMembersBlacklistDomain[]>> {
    return this.service.listEntries(gymId);
  }
}

@ApiTags('Admin Members - Blacklist')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/members/blacklist')
export class AdminMembersBlacklistCommandController {
  constructor(private readonly service: AdminMembersBlacklistService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_BLACKLIST_RATE_TIER)
  @ApiOperation({ summary: 'Blacklist a member and revoke resources' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createEntry(
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminMembersBlacklistCreateDto,
  ): Promise<ApiSuccess<AdminMembersBlacklistDomain>> {
    return this.service.createEntry(gymId, body);
  }

  @Patch(':id/revoke')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_BLACKLIST_RATE_TIER)
  @ApiOperation({ summary: 'Revoke a blacklist ban' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  revokeEntry(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminMembersBlacklistDomain>> {
    return this.service.revokeEntry(gymId, id);
  }
}
