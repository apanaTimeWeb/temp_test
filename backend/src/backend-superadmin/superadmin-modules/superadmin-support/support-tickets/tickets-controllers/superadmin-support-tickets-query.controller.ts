// RESPONSIBILITY: HTTP query controller for support-tickets.
// FLOW: HTTP GET -> SuperadminSupportTicketsQueryController -> SuperadminSupportTicketsService -> PostgreSQL

import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Controller,
  Get,
  HttpStatus,
  Param,
  Query,
  Res,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import type { Response } from 'express';

import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SUPPORT_TICKETS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';
import { SuperadminSupportTicketsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-exceptions/superadmin-support-tickets-exceptions.js';
import { SuperadminSupportTicketsService } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-services/superadmin-support-tickets.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - support-tickets')
@Controller([SUPERADMIN_SUPPORT_TICKETS_ROUTE_PREFIX, `api/v1/${SUPERADMIN_SUPPORT_TICKETS_ROUTE_PREFIX}`])
export class SuperadminSupportTicketsQueryController {
  constructor(private readonly service: SuperadminSupportTicketsService) {}

  @ApiOperation({ summary: 'List support tickets with filtering and pagination' })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'priority', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tickets returned.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Get()
  list(@Query() query: Record<string, unknown>) {
    const { format, status, priority, category, search, page, limit, ...extra } = query ?? {};
    if (Object.keys(extra).length > 0) {
      throw new SuperadminSupportTicketsValidationException(
        'SUPPORT.TICKETS.INVALID_QUERY',
        'Unexpected query parameters are not allowed.',
      );
    }
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSupportTicketsValidationException(
        'SUPPORT.TICKETS.INVALID_FORMAT',
        'Supported format values are json or rag.',
      );
    }
    const pageStr = typeof page === 'string' ? page.trim() : '';
    const limitStr = typeof limit === 'string' ? limit.trim() : '';
    return this.service.list(
      {
        status: typeof status === 'string' ? status : undefined,
        priority: typeof priority === 'string' ? priority : undefined,
        category: typeof category === 'string' ? category : undefined,
        search: typeof search === 'string' ? search : undefined,
        ...(pageStr !== '' ? { page: Number(pageStr) } : {}),
        ...(limitStr !== '' ? { limit: Number(limitStr) } : {}),
      },
      format === 'rag' ? 'rag' : 'json',
    );
  }

  @ApiOperation({ summary: 'List active libraries for support ticket tenant selection' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Libraries returned.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid search parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Get('libraries')
  listLibraries(@Query('search') search?: string) {
    return this.service.listLibraries(search);
  }

  @ApiOperation({ summary: 'List active superadmin/platform_admin support agents' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Support agents returned.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Persistence error.' })
  @Get('agents')
  listAgents() {
    return this.service.listAgents();
  }

  @ApiOperation({ summary: 'Download verified tenant-uploaded support ticket attachment' })
  @ApiParam({ name: 'ticketId', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Binary attachment stream.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Attachment not found.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get(':ticketId/attachment')
  async downloadTicketAttachment(@Param('ticketId') ticketId: string, @Res() res: Response): Promise<void> {
    const file = await this.service.downloadTicketAttachment(ticketId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.buffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${file.displayName.replaceAll('"', '')}"`);
    res.end(file.buffer);
  }

  @ApiOperation({ summary: 'Get latest persisted support access lease for a ticket' })
  @ApiParam({ name: 'ticketId', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Access lease returned (or null).' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get(':ticketId/access-lease')
  getAccessLease(@Param('ticketId') ticketId: string) {
    return this.service.getAccessLease(ticketId);
  }
}
