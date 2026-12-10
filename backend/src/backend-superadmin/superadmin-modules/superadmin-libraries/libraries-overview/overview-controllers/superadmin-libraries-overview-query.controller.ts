// RESPONSIBILITY: HTTP boundary of libraries-overview: serves GET /superadmin/libraries/directory/plans, GET /superadmin/libraries/directory/:libraryId/organization, GET /superadmin/libraries/directory; verifies the actor via guards and delegates to LibraryDirectoryQueryService (no business logic or SQL).
// FLOW: HTTP request -> LibraryDirectoryQueryController -> LibraryDirectoryQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
// Serve a bounded library directory page through the platform authentication and error contracts.
import { Controller, Get, Header, Inject, Param, Query, Req, Res, UseFilters, UseGuards } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { newRequestId } from '@/core/http/services/core-platform-request.service.js';
import { CorePlatformJwtGuard } from '@/core/identity/guards/core-platform-jwt.guard.js';

import { LibraryDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-library-directory-query.service.js';

type DirectoryRequest = { headers: { authorization?: string }; socket: { remoteAddress?: string } };
type DirectoryResponse = { setHeader(key: string, value: string): void };

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - libraries-overview')
@Controller(['api/v1/superadmin/libraries/directory', 'api/v1/superadmin/libraries'])
@UseGuards(CorePlatformJwtGuard)
@UseFilters(CoreApiExceptionFilter)
export class LibraryDirectoryQueryController {
  constructor(@Inject(LibraryDirectoryQueryService) private readonly directory: LibraryDirectoryQueryService) {}

  @ApiOperation({ summary: 'GET libraries-overview (plans)' })
  @Get('plans')
  @Header('Cache-Control', 'no-store')
  async plans(@Req() request: DirectoryRequest, @Query() query: unknown, @Res({ passthrough: true }) response: DirectoryResponse,
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    const id = newRequestId();
    const result = await this.directory.plans(request.headers.authorization, request.socket.remoteAddress, id, query);
    response.setHeader('X-Request-Id', id);
    return result;
  }

  @ApiOperation({ summary: 'GET libraries-overview (:libraryId/organization)' })
  @Get(':libraryId/organization')
  @Header('Cache-Control', 'no-store')
  async organization(@Req() request: DirectoryRequest, @Param('libraryId') libraryId: string, @Res({ passthrough: true }) response: DirectoryResponse) {
    const id = newRequestId();
    const result = await this.directory.organization(request.headers.authorization, request.socket.remoteAddress, id, libraryId);
    response.setHeader('X-Request-Id', id);
    return result;
  }

  @ApiOperation({ summary: 'GET libraries-overview (root)' })
  @Get()
  @Header('Cache-Control', 'no-store')
  async list(
    @Req() request: DirectoryRequest,
    @Query() query: unknown,
    @Res({ passthrough: true }) response: DirectoryResponse,
  ) {
    const requestId = newRequestId();
    const result = await this.directory.list(request.headers.authorization, request.socket.remoteAddress, requestId, query);
    response.setHeader('X-Request-Id', requestId);
    return result;
  }
}
