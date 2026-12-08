// RESPONSIBILITY: Query & command controllers for member blacklist (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_MEMBERS_BLACKLIST_RATE_TIER } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';
import { AdminMembersBlacklistCreateDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-dto/admin-members-blacklist.dto.js';
import { AdminMembersBlacklistService } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-services/admin-members-blacklist.service.js';

@ApiTags('Admin Members - Blacklist')
@Controller('api/v1/admin/members/blacklist')
export class AdminMembersBlacklistQueryController {
  constructor(private readonly service: AdminMembersBlacklistService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_BLACKLIST_RATE_TIER)
  @ApiOperation({ summary: 'List blacklisted members for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listEntries(@Headers('x-library-id') gymId?: string): Promise<ApiSuccess<AdminMembersBlacklistDomain[]>> {
    return this.service.listEntries(gymId);
  }
}

@ApiTags('Admin Members - Blacklist')
@Controller('api/v1/admin/members/blacklist')
export class AdminMembersBlacklistCommandController {
  constructor(private readonly service: AdminMembersBlacklistService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_BLACKLIST_RATE_TIER)
  @ApiOperation({ summary: 'Blacklist a member and revoke resources' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createEntry(
    @Headers('x-library-id') gymId: string | undefined,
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
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminMembersBlacklistDomain>> {
    return this.service.revokeEntry(gymId, id);
  }
}
