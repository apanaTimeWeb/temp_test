// RESPONSIBILITY: HTTP boundary of libraries-overview: serves GET /superadmin/libraries/directory/plans, GET /superadmin/libraries/directory/:libraryId/organization, GET /superadmin/libraries/directory; verifies the actor via guards and delegates to LibraryDirectoryQueryService (no business logic or SQL).
// FLOW: HTTP request -> LibraryDirectoryQueryController -> LibraryDirectoryQueryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
// Serve a bounded library directory page through the platform authentication and error contracts.
import { BadRequestException, Controller, Get, Header, HttpStatus, Inject, Param, Query, Req, Res, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';
import { newRequestId } from '@/core/http/services/core-platform-request.service.js';
import { CorePlatformJwtGuard } from '@/core/identity/guards/core-platform-jwt.guard.js';

import { mapLibrariesOverviewToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-mappers/superadmin-libraries-overview-rag.mapper.js';
import { LibraryDirectoryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-library-directory-query.service.js';
import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

type DirectoryRequest = { headers: { authorization?: string }; socket: { remoteAddress?: string } };
type DirectoryResponse = { setHeader(key: string, value: string): void };

function assertValidFormat(format?: string): void {
  if (format !== undefined && format !== 'json' && format !== 'rag') {
    throw new BadRequestException('VALIDATION.DTO.FAILED');
  }
}

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-overview')
@Controller(['api/v1/superadmin/libraries/directory', 'api/v1/superadmin/libraries'])
@UseGuards(CorePlatformJwtGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
export class LibraryDirectoryQueryController {
  constructor(@Inject(LibraryDirectoryQueryService) private readonly directory: LibraryDirectoryQueryService) {}

  @ApiOperation({ summary: 'GET libraries-overview (plan-options)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active SaaS plans and module previews retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @Get('plan-options')
  @Header('Cache-Control', 'no-store')
  async planOptions(
    @Req() request: DirectoryRequest,
    @Res({ passthrough: true }) response: DirectoryResponse,
  ) {
    const id = newRequestId();
    const result = await this.directory.planOptions(request.headers.authorization, request.socket.remoteAddress, id);
    response.setHeader('X-Request-Id', id);
    return result;
  }

  @ApiOperation({ summary: 'GET libraries-overview (validate-promotion)' })
  @ApiQuery({ name: 'code', required: true, type: String })
  @ApiQuery({ name: 'planId', required: true, type: String })
  @ApiQuery({ name: 'billingCycle', required: false, enum: ['MONTHLY', 'HALF_YEARLY', 'YEARLY'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Promo code validated for selected onboarding plan.' })
  @Get('validate-promotion')
  @Header('Cache-Control', 'no-store')
  async validatePromotion(
    @Req() request: DirectoryRequest,
    @Res({ passthrough: true }) response: DirectoryResponse,
    @Query('code') code?: string,
    @Query('planId') planId?: string,
    @Query('billingCycle') billingCycle?: string,
  ) {
    const id = newRequestId();
    const result = await this.directory.validatePromotion(request.headers.authorization, request.socket.remoteAddress, id, code, planId, billingCycle);
    response.setHeader('X-Request-Id', id);
    return result;
  }

  @ApiOperation({ summary: 'GET libraries-overview (plans)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library plans retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @Get('plans')
  @Header('Cache-Control', 'no-store')
  async plans(
    @Req() request: DirectoryRequest,
    @Query() query: unknown,
    @Res({ passthrough: true }) response: DirectoryResponse,
    @Query('format') format?: string,
  ) {
    assertValidFormat(format);
    const id = newRequestId();
    const result = await this.directory.plans(request.headers.authorization, request.socket.remoteAddress, id, query);
    response.setHeader('X-Request-Id', id);
    if (format === 'rag') {
      return { format: 'rag', module: 'libraries-overview-plans', data: result };
    }
    return result;
  }

  @ApiOperation({ summary: 'GET libraries-overview (:libraryId/organization)' })
  @ApiParam({ name: 'libraryId', description: 'Library UUID.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library organization retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Library not found.' })
  @Get(':libraryId/organization')
  @Header('Cache-Control', 'no-store')
  async organization(@Req() request: DirectoryRequest, @Param('libraryId') libraryId: string, @Res({ passthrough: true }) response: DirectoryResponse) {
    const id = newRequestId();
    const result = await this.directory.organization(request.headers.authorization, request.socket.remoteAddress, id, libraryId);
    response.setHeader('X-Request-Id', id);
    return result;
  }

  @ApiOperation({ summary: 'GET libraries-overview (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library directory retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid directory filter query.' })
  @Get()
  @Header('Cache-Control', 'no-store')
  async list(
    @Req() request: DirectoryRequest,
    @Query() query: unknown,
    @Res({ passthrough: true }) response: DirectoryResponse,
    @Query('format') format?: string,
  ) {
    assertValidFormat(format);
    const requestId = newRequestId();
    const result = await this.directory.list(request.headers.authorization, request.socket.remoteAddress, requestId, query);
    response.setHeader('X-Request-Id', requestId);
    if (format === 'rag') {
      const items = ((result as { data?: { items?: readonly LibraryOverviewDomainRecord[] } })?.data?.items ?? []) as readonly LibraryOverviewDomainRecord[];
      return { format: 'rag', module: 'libraries-overview', document: mapLibrariesOverviewToRagMarkdown(items) };
    }
    return result;
  }
}
