// RESPONSIBILITY: Query & command controllers for member directory (Rule 48).
import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_MEMBERS_DIRECTORY_RATE_TIER } from '../directory-constants/admin-members-directory.constants.ts';
import type { AdminMembersDirectoryDomain } from '../directory-domain/admin-members-directory.domain.ts';
import {
  AdminMembersDirectoryCreateDto,
  AdminMembersDirectoryUpdateDto,
} from '../directory-dto/admin-members-directory.dto.ts';
import { AdminMembersDirectoryService } from '../directory-services/admin-members-directory.service.ts';

@ApiTags('Admin Members - Directory')
@Controller('api/v1/admin/members')
export class AdminMembersDirectoryQueryController {
  constructor(private readonly service: AdminMembersDirectoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'List enrolled library members' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false })
  listMembers(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain[]>> {
    return this.service.listMembers(gymId, branchId, status);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Get member profile by ID' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getMember(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    return this.service.getMember(gymId, id);
  }
}

@ApiTags('Admin Members - Directory')
@Controller('api/v1/admin/members')
export class AdminMembersDirectoryCommandController {
  constructor(private readonly service: AdminMembersDirectoryService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Enroll a new library member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createMember(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminMembersDirectoryCreateDto,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    return this.service.createMember(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Update member profile or seat/shift/locker' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateMember(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminMembersDirectoryUpdateDto,
  ): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    return this.service.updateMember(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_MEMBERS_DIRECTORY_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a member' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteMember(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ deleted: boolean }>> {
    return this.service.deleteMember(gymId, id);
  }
}
