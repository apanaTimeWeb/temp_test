// RESPONSIBILITY: HTTP query boundary for subscriptions-active-subscribers.
// FLOW: HTTP GET -> SuperadminSubscriptionsActiveSubscribersQueryQueryController -> QueryService -> enveloped JSON or direct RAG response

import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Controller,
  Get,
  HttpStatus,
  Query,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  Roles,
  UserRole,
} from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import {
  SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES,
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-constants/superadmin-subscriptions-active-subscribers-constants.js';
import { SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-active-subscribers/active-subscribers-services/superadmin-subscriptions-active-subscribers-active-subscribers-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - subscriptions-active-subscribers')
@Controller([
  SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_ROUTE_PREFIX}`,
])
export class SuperadminSubscriptionsActiveSubscribersQueryQueryController {
  constructor(
    private readonly queryService: SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService,
  ) {}

  private extractActor(req: {
    user?: Record<string, unknown>;
    headers?: Record<string, string | undefined>;
    ip?: string;
  }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'List active subscribers with KPI summary or RAG output' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: [...SUPERADMIN_ACTIVE_SUBSCRIBER_PAYMENT_STATUSES, 'ALL'],
  })
  @ApiQuery({ name: 'plan', required: false, type: String })
  @ApiQuery({ name: 'cycle', required: false, enum: ['Monthly', 'Yearly', 'ALL'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active subscribers listed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Internal persistence error.',
  })
  @Get()
  list(
    @Req()
    req: {
      user?: Record<string, unknown>;
      headers?: Record<string, string | undefined>;
      ip?: string;
    },
    @Query() query: Record<string, unknown>,
    @Query('format') format?: string,
  ) {
    return this.queryService.execute(
      this.extractActor(req),
      format === 'rag' ? { ...query, format: 'rag' } : query,
    );
  }
}
